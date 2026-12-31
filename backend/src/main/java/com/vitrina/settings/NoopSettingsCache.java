package com.vitrina.settings;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.function.Supplier;

// Used when app.cache.enabled=false (tests, or running without Redis).
@Component
@ConditionalOnProperty(name = "app.cache.enabled", havingValue = "false")
public class NoopSettingsCache implements SettingsCache {

    @Override
    public <T> T get(String key, Class<T> type, Supplier<T> loader) {
        return loader.get();
    }

    @Override
    public void evictNow() {
    }
}
