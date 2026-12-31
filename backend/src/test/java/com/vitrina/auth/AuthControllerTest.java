package com.vitrina.auth;

import com.jayway.jsonpath.JsonPath;
import com.vitrina.auth.entity.Admin;
import com.vitrina.auth.repository.AdminRepository;
import com.vitrina.support.InMemoryFixedWindowRateLimiter;
import com.vitrina.support.RateLimiterTestConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(RateLimiterTestConfig.class)
class AuthControllerTest {

    private static final String EMAIL = "admin@test.com";
    private static final String PASSWORD = "secret123";

    @Autowired MockMvc mockMvc;
    @Autowired AdminRepository admins;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired InMemoryFixedWindowRateLimiter rateLimiter;

    @BeforeEach
    void setUp() {
        rateLimiter.reset();
        admins.deleteAll();
        admins.save(new Admin(EMAIL, passwordEncoder.encode(PASSWORD)));
    }

    private String loginBody(String email, String password) {
        return """
                {"email": "%s", "password": "%s"}
                """.formatted(email, password);
    }

    @Test
    void login_withCorrectCredentials_returnsToken() throws Exception {
        mockMvc.perform(post("/api/public/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody(EMAIL, PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void login_withWrongPassword_returns401() throws Exception {
        mockMvc.perform(post("/api/public/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody(EMAIL, "wrong-password")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void login_withInvalidEmailFormat_returns400() throws Exception {
        mockMvc.perform(post("/api/public/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody("not-an-email", PASSWORD)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void adminEndpoint_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/admin/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void login_blockedAfterFiveFailedAttempts_evenWithCorrectPassword() throws Exception {
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/public/auth/login")
                            .with(req -> {
                                req.setRemoteAddr("203.0.113.10");
                                return req;
                            })
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(loginBody(EMAIL, "wrong-password")))
                    .andExpect(status().isUnauthorized());
        }
        mockMvc.perform(post("/api/public/auth/login")
                        .with(req -> {
                            req.setRemoteAddr("203.0.113.10");
                            return req;
                        })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody(EMAIL, PASSWORD)))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
    }

    @Test
    void login_successClearsTheCounter() throws Exception {
        for (int i = 0; i < 4; i++) {
            mockMvc.perform(post("/api/public/auth/login")
                            .with(req -> {
                                req.setRemoteAddr("203.0.113.11");
                                return req;
                            })
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(loginBody(EMAIL, "wrong-password")))
                    .andExpect(status().isUnauthorized());
        }
        mockMvc.perform(post("/api/public/auth/login")
                        .with(req -> {
                            req.setRemoteAddr("203.0.113.11");
                            return req;
                        })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody(EMAIL, PASSWORD)))
                .andExpect(status().isOk());

        // The failed counter was cleared, so five fresh failures are allowed again.
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/public/auth/login")
                            .with(req -> {
                                req.setRemoteAddr("203.0.113.11");
                                return req;
                            })
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(loginBody(EMAIL, "wrong-password")))
                    .andExpect(status().isUnauthorized());
        }
        mockMvc.perform(post("/api/public/auth/login")
                        .with(req -> {
                            req.setRemoteAddr("203.0.113.11");
                            return req;
                        })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody(EMAIL, PASSWORD)))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void login_unknownEmailStillReturns401() throws Exception {
        mockMvc.perform(post("/api/public/auth/login")
                        .with(req -> {
                            req.setRemoteAddr("203.0.113.12");
                            return req;
                        })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody("nobody@test.com", PASSWORD)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminEndpoint_withNonAdminToken_returns403() throws Exception {
        mockMvc.perform(get("/api/admin/me")
                        .with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_USER"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminEndpoint_withValidToken_returnsAdminEmail() throws Exception {
        String response = mockMvc.perform(post("/api/public/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody(EMAIL, PASSWORD)))
                .andReturn().getResponse().getContentAsString();
        String token = JsonPath.read(response, "$.token");

        mockMvc.perform(get("/api/admin/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(content().string(EMAIL));
    }
}