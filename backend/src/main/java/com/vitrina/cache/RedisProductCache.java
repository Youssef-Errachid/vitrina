package com.vitrina.cache;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.util.function.Supplier;

// Values are stored as JSON under "cache:products:v{version}:{key}".
// Evicting bumps the version, so old keys are ignored at once and expire on their own (no KEYS scan).
@Component
@ConditionalOnProperty(name = "app.cache.enabled", havingValue = "true", matchIfMissing = true)
public class RedisProductCache implements ProductCache {

    static final String VERSION_KEY = "cache:products:version";
    private static final Logger log = LoggerFactory.getLogger(RedisProductCache.class);

    private final StringRedisTemplate redis;
    private final ObjectMapper json;
    private final Duration ttl;

    public RedisProductCache(StringRedisTemplate redis, ObjectMapper json,
                             @Value("${app.cache.ttl-minutes:60}") long ttlMinutes) {
        this.redis = redis;
        this.json = json;
        this.ttl = Duration.ofMinutes(ttlMinutes);
    }

    @Override
    public <T> T get(String key, Class<T> type, Supplier<T> loader) {
        String fullKey;
        try {
            String version = redis.opsForValue().get(VERSION_KEY);
            fullKey = "cache:products:v" + (version == null ? "0" : version) + ":" + key;
            String cached = redis.opsForValue().get(fullKey);
            if (cached != null) {
                return json.readValue(cached, type);
            }
        } catch (RuntimeException e) {
            // Redis down or bad entry: serve from the database.
            log.warn("Product cache unavailable, reading from database: {}", e.getMessage());
            return loader.get();
        }
        T value = loader.get();
        try {
            redis.opsForValue().set(fullKey, json.writeValueAsString(value), ttl);
        } catch (RuntimeException e) {
            log.warn("Could not cache {}: {}", key, e.getMessage());
        }
        return value;
    }

    @Override
    public void evictAll() {
        try {
            redis.opsForValue().increment(VERSION_KEY);
        } catch (RuntimeException e) {
            // Entries still expire after the TTL.
            log.warn("Could not evict product cache: {}", e.getMessage());
        }
    }
}
