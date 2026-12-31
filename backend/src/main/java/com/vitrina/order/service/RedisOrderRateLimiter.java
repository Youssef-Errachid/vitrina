package com.vitrina.order.service;

import com.vitrina.ratelimit.FixedWindowRateLimiter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Duration;

// Fixed-window order limit per client IP, backed by the shared Redis limiter.
@Component
public class RedisOrderRateLimiter implements OrderRateLimiter {

    private final FixedWindowRateLimiter limiter;
    private final int maxOrders;
    private final Duration window;

    public RedisOrderRateLimiter(FixedWindowRateLimiter limiter,
                                 @Value("${app.orders.rate-limit.max:30}") int maxOrders,
                                 @Value("${app.orders.rate-limit.window-minutes:10}") long windowMinutes) {
        this.limiter = limiter;
        this.maxOrders = maxOrders;
        this.window = Duration.ofMinutes(windowMinutes);
    }

    @Override
    public boolean tryAcquire(String clientKey) {
        return limiter.tryAcquire("rate:orders:ip:" + clientKey, maxOrders, window).allowed();
    }
}
