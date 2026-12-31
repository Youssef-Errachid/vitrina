package com.vitrina.settings;

import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.function.Supplier;

// Public store settings cache. Redis implementation evicts by bumping a version
// key; a no-op implementation is used when the cache is disabled (tests).
public interface SettingsCache {

    <T> T get(String key, Class<T> type, Supplier<T> loader);

    void evictNow();

    default void evictAfterCommit() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    evictNow();
                }
            });
        } else {
            evictNow();
        }
    }
}
