package com.vitrina.settings;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Checks that public settings are cached and that an admin update evicts the
// cache after commit (using an in-memory cache instead of Redis).
@SpringBootTest
@AutoConfigureMockMvc
@Import(SettingsCacheEvictionTest.InMemorySettingsCacheConfig.class)
class SettingsCacheEvictionTest {

    @TestConfiguration
    static class InMemorySettingsCacheConfig {
        @Bean
        @Primary
        InMemorySettingsCache inMemorySettingsCache() {
            return new InMemorySettingsCache();
        }
    }

    static class InMemorySettingsCache implements SettingsCache {
        private final Map<String, Object> entries = new ConcurrentHashMap<>();
        final AtomicInteger evictions = new AtomicInteger();

        @Override
        public <T> T get(String key, Class<T> type, Supplier<T> loader) {
            Object cached = entries.get(key);
            if (cached != null) {
                return type.cast(cached);
            }
            T value = loader.get();
            entries.put(key, value);
            return value;
        }

        @Override
        public void evictNow() {
            evictions.incrementAndGet();
            entries.clear();
        }

        void clear() {
            entries.clear();
            evictions.set(0);
        }
    }

    @Autowired MockMvc mockMvc;
    @Autowired SettingsRepository settings;
    @Autowired JdbcTemplate jdbc;
    @Autowired InMemorySettingsCache cache;

    @BeforeEach
    @AfterEach
    void clean() {
        settings.deleteAll();
        cache.clear();
    }

    private static RequestPostProcessor admin() {
        return jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN"));
    }

    @Test
    void publicSettings_areCached_andAdminUpdateEvictsAfterCommit() throws Exception {
        Settings s = new Settings();
        s.setId(1L);
        s.setWhatsappNumber("0611111111");
        settings.save(s);

        mockMvc.perform(get("/api/public/settings"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.whatsappNumber").value("0611111111"));

        // Change the row behind the app's back: the cached response is still served.
        jdbc.update("update store_settings set whatsapp_number = '0622222222' where id = 1");
        mockMvc.perform(get("/api/public/settings"))
                .andExpect(jsonPath("$.whatsappNumber").value("0611111111"));
        assertEquals(0, cache.evictions.get());

        mockMvc.perform(put("/api/admin/settings").with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"whatsappNumber\":\"0633333333\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.whatsappNumber").value("+212633333333"));

        assertEquals(1, cache.evictions.get());
        mockMvc.perform(get("/api/public/settings"))
                .andExpect(jsonPath("$.whatsappNumber").value("+212633333333"));
    }

    @Test
    void failedUpdate_doesNotEvictCache() throws Exception {
        Settings s = new Settings();
        s.setId(1L);
        s.setWhatsappNumber("0611111111");
        settings.save(s);

        mockMvc.perform(get("/api/public/settings"))
                .andExpect(jsonPath("$.whatsappNumber").value("0611111111"));

        mockMvc.perform(put("/api/admin/settings").with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"whatsappNumber\":\"invalid\"}"))
                .andExpect(status().isBadRequest());

        assertEquals(0, cache.evictions.get());
        mockMvc.perform(get("/api/public/settings"))
                .andExpect(jsonPath("$.whatsappNumber").value("0611111111"))
                .andExpect(jsonPath("$.metaPixelId", nullValue()));
    }
}
