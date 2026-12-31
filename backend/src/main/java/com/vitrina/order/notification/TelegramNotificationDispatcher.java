package com.vitrina.order.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

// Runs on its own executor, separate from Meta CAPI, and after the order transaction commits.
@Service
public class TelegramNotificationDispatcher {

    private static final Logger log = LoggerFactory.getLogger(TelegramNotificationDispatcher.class);

    private final TelegramNotifier notifier;

    public TelegramNotificationDispatcher(TelegramNotifier notifier) {
        this.notifier = notifier;
    }

    @Async("telegramExecutor")
    public void dispatch(OrderNotificationEvent event) {
        try {
            notifier.notifyOrder(event);
        } catch (RuntimeException e) {
            // Never log the exception message or stack trace (the token is in the request URL).
            log.warn("Telegram notification failed for order {}", event.orderId());
        }
    }
}
