package com.vitrina.order.notification;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class TelegramNotificationListener {

    private final TelegramNotificationDispatcher dispatcher;

    public TelegramNotificationListener(TelegramNotificationDispatcher dispatcher) {
        this.dispatcher = dispatcher;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderPlaced(OrderNotificationEvent event) {
        try {
            dispatcher.dispatch(event);
        } catch (RuntimeException ignored) {
            // Notifications can never fail or delay an order.
        }
    }
}
