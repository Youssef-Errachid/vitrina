package com.vitrina.settings;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Covers: access control, validation, no secrets in responses, cache eviction on
// update, settings rendered in the HTML, and </script> escaping.
@SpringBootTest
@AutoConfigureMockMvc
class SettingsControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired SettingsRepository settings;

    @BeforeEach
    @AfterEach
    void clean() {
        settings.deleteAll();
    }

    // Simulates a logged-in admin without calling the login endpoint.
    private static RequestPostProcessor admin() {
        return jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN"));
    }

    // The settings table is a singleton (id = 1); tests re-create it because
    // clean() wipes the table.
    private Settings givenBlankSettings() {
        Settings s = new Settings();
        s.setId(1L);
        return settings.save(s);
    }

    @Test
    void adminSettings_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/admin/settings"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminSettings_withToken_returnsSettings() throws Exception {
        givenBlankSettings();
        mockMvc.perform(get("/api/admin/settings").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.whatsappNumber", nullValue()))
                .andExpect(jsonPath("$.metaPixelId", nullValue()))
                .andExpect(jsonPath("$.contactEmail", nullValue()));
    }

    @Test
    void publicSettings_withoutToken_returnsSettings() throws Exception {
        givenBlankSettings();
        mockMvc.perform(get("/api/public/settings"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.whatsappNumber", nullValue()));
    }

    @Test
    void update_invalidPhone_returns400() throws Exception {
        givenBlankSettings();
        mockMvc.perform(put("/api/admin/settings").with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"whatsappNumber\":\"not-a-phone\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void update_invalidPixel_returns400() throws Exception {
        givenBlankSettings();
        mockMvc.perform(put("/api/admin/settings").with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"metaPixelId\":\"abc-123\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void update_invalidEmail_returns400() throws Exception {
        givenBlankSettings();
        mockMvc.perform(put("/api/admin/settings").with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contactEmail\":\"not-an-email\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void update_valid_thenPublicReturnsNewValue() throws Exception {
        givenBlankSettings();
        mockMvc.perform(put("/api/admin/settings").with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"whatsappNumber\":\"0612345678\",\"metaPixelId\":\"123456789\"," +
                                "\"contactEmail\":\"owner@example.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.whatsappNumber").value("+212612345678"))
                .andExpect(jsonPath("$.metaPixelId").value("123456789"))
                .andExpect(jsonPath("$.contactEmail").value("owner@example.com"));

        // After an update the cache is evicted, so a fresh read returns the new value.
        mockMvc.perform(get("/api/public/settings"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.whatsappNumber").value("+212612345678"))
                .andExpect(jsonPath("$.metaPixelId").value("123456789"));
    }

    @Test
    void update_normalizesWhatsappNumberToInternationalFormat() throws Exception {
        givenBlankSettings();
        for (String input : new String[]{"0612345678", "00212612345678", "+212 612 34 56 78"}) {
            mockMvc.perform(put("/api/admin/settings").with(admin())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"whatsappNumber\":\"" + input + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.whatsappNumber").value("+212612345678"));
            org.junit.jupiter.api.Assertions.assertEquals("+212612345678",
                    settings.findById(1L).orElseThrow().getWhatsappNumber());
        }
    }

    @Test
    void update_clearsFieldsWhenEmpty() throws Exception {
        Settings s = givenBlankSettings();
        s.setWhatsappNumber("0612345678");
        settings.save(s);

        mockMvc.perform(put("/api/admin/settings").with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"whatsappNumber\":\"\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.whatsappNumber", nullValue()));
    }

    @Test
    void settingsPresentInHtml() throws Exception {
        givenBlankSettings();
        mockMvc.perform(get("/privacy"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("id=\"vitrina-settings\"")));
    }

    @Test
    void scriptClosingTagInSettingCannotBreakThePage() throws Exception {
        Settings s = givenBlankSettings();
        s.setHeroTitleFr("</script><script>alert(1)</script>&>\u2028\u2029");
        settings.save(s);

        mockMvc.perform(get("/privacy"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("id=\"vitrina-settings\"")))
                .andExpect(content().string(containsString("heroTitle")))
                // JSON unicode escapes keep the data valid JSON (unlike HTML entities,
                // which would stay literal inside a JSON script) and no raw </script>
                // can close the script block early.
                .andExpect(content().string(containsString(
                        "\\u003c/script\\u003e\\u003cscript\\u003ealert(1)\\u003c/script\\u003e\\u0026\\u003e\\u2028\\u2029")))
                .andExpect(content().string(not(containsString("</script><script>alert(1)"))));
    }

    @Test
    void tooLongText_returns400() throws Exception {
        givenBlankSettings();
        String longTitle = "a".repeat(301);
        mockMvc.perform(put("/api/admin/settings").with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"heroTitle\":{\"en\":\"" + longTitle + "\"}}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void neitherResponse_containsSecrets() throws Exception {
        givenBlankSettings();
        // The settings DTO must never expose secrets (JWT, Cloudinary, Meta CAPI token, Telegram).
        for (String body : new String[]{
                mockMvc.perform(get("/api/admin/settings").with(admin()))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(),
                mockMvc.perform(get("/api/public/settings"))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        }) {
            String lower = body.toLowerCase();
            org.junit.jupiter.api.Assertions.assertFalse(lower.contains("jwt"), body);
            org.junit.jupiter.api.Assertions.assertFalse(lower.contains("cloudinary"), body);
            org.junit.jupiter.api.Assertions.assertFalse(lower.contains("telegram"), body);
            org.junit.jupiter.api.Assertions.assertFalse(lower.contains("token"), body);
            org.junit.jupiter.api.Assertions.assertFalse(lower.contains("secret"), body);
            org.junit.jupiter.api.Assertions.assertFalse(lower.contains("capi"), body);
        }
    }

    @Test
    void update_createsMissingRowWithSingletonId() throws Exception {
        // No settings row at all: update must still save under id = 1.
        mockMvc.perform(put("/api/admin/settings").with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"whatsappNumber\":\"0612345678\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.whatsappNumber").value("+212612345678"));
        org.junit.jupiter.api.Assertions.assertEquals(1, settings.count());
        org.junit.jupiter.api.Assertions.assertTrue(settings.existsById(1L));
    }
}
