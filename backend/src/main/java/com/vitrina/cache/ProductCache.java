package com.vitrina.cache;

import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.function.Supplier;

// Cache for published product data (cahier §6: "published products are cached in Redis and evicted on update").
public interface ProductCache {

    // Returns the cached value, or calls the loader and caches its result. Exceptions from the loader are not cached.
    <T> T get(String key, Class<T> type, Supplier<T> loader);

    // Drops every cached entry.
    void evictAll();

    // Evicts once the current transaction has committed, so a reader can't re-cache the old data.
    default void evictAfterCommit() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    evictAll();
                }
            });
        } else {
            evictAll();
        }
    }
}
