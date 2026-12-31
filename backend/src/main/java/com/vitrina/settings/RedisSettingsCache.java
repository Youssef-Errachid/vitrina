package com.vitrina.settings;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.util.function.Supplier;

// Values are stored as JSON under "cache:settings:v{version}:public".
// Evicting bumps the version, so old entries are ignored at once and expire on
// their own (no KEYS scan).
@Component
@ConditionalOnProperty(name = "app.cache.enabled", havingValue = "true", matchIfMissing = true)
public class RedisSettingsCache implements SettingsCache {

    private static final Logger log = LoggerFactory.getLogger(RedisSettingsCache.class);
    private static final String VERSION_KEY = "cache:settings:version";
    private static final String PUBLIC_KEY = "cache:settings:v%s:public";

    private final StringRedisTemplate redis;
    private final ObjectMapper json;
    private final Duration ttl;

    public RedisSettingsCache(StringRedisTemplate redis, ObjectMapper json,
                              @Value("${app.cache.ttl-minutes:60}") long ttlMinutes) {
        this.redis = redis;
        this.json = json;
        this.ttl = Duration.ofMinutes(ttlMinutes);
    }

    @Override
    public <T> T get(String key, Class<T> type, Supplier<T> loader) {
        try {
            String version = redis.opsForValue().get(VERSION_KEY);
            String fullKey = PUBLIC_KEY.formatted(version == null ? "0" : version);
            String cached = redis.opsForValue().get(fullKey);
            if (cached != null) {
                return json.readValue(cached, type);
            }
        } catch (RuntimeException e) {
            // Redis down or bad entry: serve from the database.
            log.warn("Settings cache unavailable, reading from database: {}", e.getMessage());
        }
        T value = loader.get();
        try {
            String version = redis.opsForValue().get(VERSION_KEY);
            String fullKey = PUBLIC_KEY.formatted(version == null ? "0" : version);
            redis.opsForValue().set(fullKey, json.writeValueAsString(value), ttl);
        } catch (RuntimeException e) {
            log.warn("Could not cache settings: {}", e.getMessage());
        }
        return value;
    }

    @Override
    public void evictNow() {
        try {
            redis.opsForValue().increment(VERSION_KEY);
        } catch (RuntimeException e) {
            // Entries still expire after the TTL.
            log.warn("Could not evict settings cache: {}", e.getMessage());
        }
    }
}
