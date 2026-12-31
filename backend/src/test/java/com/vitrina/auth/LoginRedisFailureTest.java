package com.vitrina.auth;

import com.vitrina.auth.entity.Admin;
import com.vitrina.auth.repository.AdminRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class LoginRedisFailureTest {

    private static final String EMAIL = "admin@test.com";
    private static final String PASSWORD = "secret123";

    @Autowired MockMvc mockMvc;
    @Autowired AdminRepository admins;
    @Autowired PasswordEncoder passwordEncoder;

    @MockitoBean StringRedisTemplate redis;

    @BeforeEach
    void setUp() {
        admins.deleteAll();
        admins.save(new Admin(EMAIL, passwordEncoder.encode(PASSWORD)));
        given(redis.opsForValue()).willThrow(new RedisConnectionFailureException("redis down"));
        given(redis.delete(anyString())).willThrow(new RedisConnectionFailureException("redis down"));
    }

    @Test
    void login_withCorrectCredentials_worksWhenRedisIsDown() throws Exception {
        mockMvc.perform(post("/api/public/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "%s", "password": "%s"}
                                """.formatted(EMAIL, PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }
}
