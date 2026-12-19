package com.vitrina.cache;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.function.Supplier;

// Used when app.cache.enabled=false (tests, or running without Redis).
@Component
@ConditionalOnProperty(name = "app.cache.enabled", havingValue = "false")
public class NoopProductCache implements ProductCache {

    @Override
    public <T> T get(String key, Class<T> type, Supplier<T> loader) {
        return loader.get();
    }

    @Override
    public void evictAll() {
    }
}
