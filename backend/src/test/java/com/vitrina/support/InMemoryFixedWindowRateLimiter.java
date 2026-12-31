package com.vitrina.support;

import com.vitrina.ratelimit.FixedWindowRateLimiter;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

// Test double for the shared limiter: same fixed-window semantics, no Redis.
public class InMemoryFixedWindowRateLimiter implements FixedWindowRateLimiter {

    private record Counter(long count, long expiresAtNanos) {
    }

    private final Map<String, Counter> counters = new ConcurrentHashMap<>();

    @Override
    public Attempt tryAcquire(String key, int max, Duration window) {
        long now = System.nanoTime();
        Counter updated = counters.compute(key, (k, current) -> {
            if (current == null || current.expiresAtNanos() <= now) {
                return new Counter(1, now + window.toNanos());
            }
            return new Counter(current.count() + 1, current.expiresAtNanos());
        });
        if (updated.count() <= max) {
            return new Attempt(true, 0);
        }
        long remaining = Math.max(1,
                (updated.expiresAtNanos() - now + 999_999_999L) / 1_000_000_000L);
        return new Attempt(false, remaining);
    }

    @Override
    public void clear(String key) {
        counters.remove(key);
    }

    public void reset() {
        counters.clear();
    }
}
