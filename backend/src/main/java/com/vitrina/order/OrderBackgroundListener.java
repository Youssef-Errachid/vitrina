package com.vitrina.order;

import com.vitrina.order.notification.TelegramNotificationDispatcher;
import com.vitrina.order.tracking.MetaCapiDispatcher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.function.Supplier;

// Starts both order background tasks after commit and optionally waits for them together.
@Component
public class OrderBackgroundListener {

    private static final Logger log = LoggerFactory.getLogger(OrderBackgroundListener.class);

    private final MetaCapiDispatcher metaCapiDispatcher;
    private final TelegramNotificationDispatcher telegramDispatcher;
    private final long awaitMs;

    public OrderBackgroundListener(MetaCapiDispatcher metaCapiDispatcher,
                                   TelegramNotificationDispatcher telegramDispatcher,
                                   @Value("${app.background.await-ms:0}") long awaitMs) {
        this.metaCapiDispatcher = metaCapiDispatcher;
        this.telegramDispatcher = telegramDispatcher;
        this.awaitMs = awaitMs;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderPlaced(OrderPlacedEvent event) {
        CompletableFuture<Void> tracking = start(() -> metaCapiDispatcher.dispatch(event.tracking()));
        CompletableFuture<Void> telegram = start(() -> telegramDispatcher.dispatch(event.notification()));
        if (awaitMs <= 0) {
            return;
        }
        try {
            // handle() keeps waiting for the other task even if one fails.
            CompletableFuture.allOf(
                    tracking.handle((ignored, error) -> null),
                    telegram.handle((ignored, error) -> null))
                    .get(awaitMs, TimeUnit.MILLISECONDS);
        } catch (TimeoutException e) {
            log.warn("Background order tasks did not finish within {} ms", awaitMs);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (ExecutionException | RuntimeException e) {
            // Background task failures must never fail or roll back the order.
            log.warn("Background order task failed");
        }
    }

    private static CompletableFuture<Void> start(Supplier<CompletableFuture<Void>> task) {
        try {
            CompletableFuture<Void> future = task.get();
            return future == null ? CompletableFuture.completedFuture(null) : future;
        } catch (RuntimeException e) {
            return CompletableFuture.completedFuture(null);
        }
    }
}
