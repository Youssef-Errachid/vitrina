package com.vitrina.ratelimit;

import java.time.Duration;

// Shared fixed-window counter implementation for login, orders and visits.
public interface FixedWindowRateLimiter {

    Attempt tryAcquire(String key, int max, Duration window);

    void clear(String key);

    record Attempt(boolean allowed, long retryAfterSeconds) {
    }
}
