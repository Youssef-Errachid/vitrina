package com.vitrina.order.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;

// Fixed window: one Redis counter per client, which expires at the end of the window.
@Component
public class RedisOrderRateLimiter implements OrderRateLimiter {

    private static final Logger log = LoggerFactory.getLogger(RedisOrderRateLimiter.class);

    private final StringRedisTemplate redis;
    private final int maxOrders;
    private final Duration window;

    public RedisOrderRateLimiter(StringRedisTemplate redis,
                                 @Value("${app.orders.rate-limit.max:5}") int maxOrders,
                                 @Value("${app.orders.rate-limit.window-minutes:10}") long windowMinutes) {
        this.redis = redis;
        this.maxOrders = maxOrders;
        this.window = Duration.ofMinutes(windowMinutes);
    }

    @Override
    public boolean tryAcquire(String clientKey) {
        String key = "rate:orders:" + clientKey;
        try {
            redis.opsForValue().setIfAbsent(key, "0", window); // starts the window with its expiry
            Long count = redis.opsForValue().increment(key);
            return count == null || count <= maxOrders;
        } catch (DataAccessException e) {
            // If Redis is down, accept the order rather than lose a sale.
            log.warn("Rate limiter unavailable, order allowed: {}", e.getMessage());
            return true;
        }
    }
}
