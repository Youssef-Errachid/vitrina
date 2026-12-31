package com.vitrina.support;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

// Use an in-memory limiter in integration tests so they never need Redis.
@TestConfiguration(proxyBeanMethods = false)
public class RateLimiterTestConfig {

    @Bean
    @Primary
    public InMemoryFixedWindowRateLimiter inMemoryFixedWindowRateLimiter() {
        return new InMemoryFixedWindowRateLimiter();
    }
}
