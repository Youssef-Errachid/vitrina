package com.vitrina.ratelimit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.concurrent.TimeUnit;

// Fixed window: one Redis counter per key, which expires at the end of the window.
@Component
public class RedisFixedWindowRateLimiter implements FixedWindowRateLimiter {

    private static final Logger log = LoggerFactory.getLogger(RedisFixedWindowRateLimiter.class);

    private final StringRedisTemplate redis;

    public RedisFixedWindowRateLimiter(StringRedisTemplate redis) {
        this.redis = redis;
    }

    @Override
    public Attempt tryAcquire(String key, int max, Duration window) {
        try {
            redis.opsForValue().setIfAbsent(key, "0", window); // starts the window with its expiry
            Long count = redis.opsForValue().increment(key);
            if (count == null || count <= max) {
                return new Attempt(true, 0);
            }
            Long ttl = redis.getExpire(key, TimeUnit.SECONDS);
            long retryAfter = ttl == null || ttl < 1 ? window.toSeconds() : ttl;
            return new Attempt(false, retryAfter);
        } catch (DataAccessException e) {
            // If Redis is down, allow the request rather than block the site.
            log.warn("Rate limiter unavailable, request allowed");
            return new Attempt(true, 0);
        }
    }

    @Override
    public void clear(String key) {
        try {
            redis.delete(key);
        } catch (DataAccessException e) {
            log.warn("Rate limiter unavailable, could not clear counter");
        }
    }
}
