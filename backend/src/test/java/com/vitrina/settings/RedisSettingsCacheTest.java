package com.vitrina.settings;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class RedisSettingsCacheTest {

    private final StringRedisTemplate redis = mock(StringRedisTemplate.class);
    @SuppressWarnings("unchecked")
    private final ValueOperations<String, String> values = mock(ValueOperations.class);
    private RedisSettingsCache cache;

    @BeforeEach
    void setUp() {
        when(redis.opsForValue()).thenReturn(values);
        cache = new RedisSettingsCache(redis, JsonMapper.builder().build(), 60);
    }

    private SettingsResponse response(String whatsapp) {
        return new SettingsResponse(whatsapp, "123", Map.of("ar", "", "fr", "Nom", "en", "Name"),
                Map.of(), "", Map.of(), "", Map.of(), Map.of(), Map.of(), Map.of(), Map.of(),
                Map.of(), Map.of(), Map.of(), Map.of(), Map.of(), Map.of(), Map.of(), Map.of());
    }

    @Test
    void miss_loadsAndStoresJson_thenHit_skipsLoader() {
        when(values.get("cache:settings:version")).thenReturn("4");
        AtomicInteger loads = new AtomicInteger();
        SettingsResponse expected = response("0612345678");

        SettingsResponse first = cache.get("public", SettingsResponse.class, () -> {
            loads.incrementAndGet();
            return expected;
        });
        assertEquals(expected, first);

        ArgumentCaptor<String> json = ArgumentCaptor.forClass(String.class);
        verify(values).set(eq("cache:settings:v4:public"), json.capture(), eq(Duration.ofMinutes(60)));

        when(values.get("cache:settings:v4:public")).thenReturn(json.getValue());
        SettingsResponse second = cache.get("public", SettingsResponse.class, () -> {
            loads.incrementAndGet();
            return response("other");
        });
        assertEquals(expected, second);
        assertEquals(1, loads.get());
    }

    @Test
    void updateDuringLoad_writesWithTheVersionReadBeforeLoading() {
        when(values.get("cache:settings:version")).thenReturn("4", "5");
        SettingsResponse expected = response("0612345678");

        SettingsResponse result = cache.get("public", SettingsResponse.class, () -> {
            // Simulate an admin update committing while the database is being read.
            cache.evictNow();
            return expected;
        });

        assertEquals(expected, result);
        verify(values, times(1)).get("cache:settings:version");
        verify(values).set(eq("cache:settings:v4:public"), anyString(), eq(Duration.ofMinutes(60)));
        verify(values, never()).set(eq("cache:settings:v5:public"), anyString(), any(Duration.class));
    }

    @Test
    void evictAfterCommit_bumpsVersionSoOldEntryIsIgnored() {
        cache.evictNow();
        verify(values).increment("cache:settings:version");
    }

    @Test
    void redisDown_fallsBackToLoader() {
        when(values.get(anyString())).thenThrow(new RedisConnectionFailureException("down"));
        SettingsResponse expected = response("0612345678");
        assertEquals(expected, cache.get("public", SettingsResponse.class, () -> expected));
        verify(values, never()).set(anyString(), anyString(), any(Duration.class));
    }

    @Test
    void evictWhenRedisDown_doesNotThrow() {
        org.mockito.Mockito.doThrow(new RedisConnectionFailureException("down"))
                .when(values).increment(anyString());
        cache.evictNow();
    }
}
