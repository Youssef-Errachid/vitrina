package com.vitrina.order.service;

import com.vitrina.ratelimit.FixedWindowRateLimiter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Duration;

// Fixed-window order limit per normalized phone number, backed by the shared Redis limiter.
@Component
public class RedisPhoneOrderRateLimiter implements PhoneOrderRateLimiter {

    private final FixedWindowRateLimiter limiter;
    private final int maxOrders;
    private final Duration window;

    public RedisPhoneOrderRateLimiter(FixedWindowRateLimiter limiter,
                                      @Value("${app.orders.phone-rate-limit.max:3}") int maxOrders,
                                      @Value("${app.orders.phone-rate-limit.window-minutes:10}") long windowMinutes) {
        this.limiter = limiter;
        this.maxOrders = maxOrders;
        this.window = Duration.ofMinutes(windowMinutes);
    }

    @Override
    public boolean tryAcquire(String phoneKey) {
        return limiter.tryAcquire("rate:orders:phone:" + phoneKey, maxOrders, window).allowed();
    }
}
