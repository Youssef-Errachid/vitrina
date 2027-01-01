package com.vitrina.order.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;

// Runs on its own executor, separate from Meta CAPI, and after the order transaction commits.
@Service
public class TelegramNotificationDispatcher {

    private static final Logger log = LoggerFactory.getLogger(TelegramNotificationDispatcher.class);

    private final TelegramNotifier notifier;
    private final Executor executor;

    public TelegramNotificationDispatcher(TelegramNotifier notifier,
                                          @Qualifier("telegramExecutor") Executor executor) {
        this.notifier = notifier;
        this.executor = executor;
    }

    public CompletableFuture<Void> dispatch(OrderNotificationEvent event) {
        return CompletableFuture.runAsync(() -> {
            try {
                notifier.notifyOrder(event);
            } catch (RuntimeException e) {
                // Never log the exception message or stack trace (the token is in the request URL).
                log.warn("Telegram notification failed for order {}", event.orderId());
            }
        }, executor);
    }
}
