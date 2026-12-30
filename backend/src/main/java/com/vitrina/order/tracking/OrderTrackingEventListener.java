package com.vitrina.order.tracking;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

// Sends only after the order transaction commits; tracking can never fail or delay the order.
@Component
public class OrderTrackingEventListener {

    private final MetaCapiDispatcher dispatcher;

    public OrderTrackingEventListener(MetaCapiDispatcher dispatcher) {
        this.dispatcher = dispatcher;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderSaved(OrderSavedEvent event) {
        try {
            dispatcher.dispatch(event);
        } catch (RuntimeException ignored) {
            // Never propagate tracking failures into the order flow.
        }
    }
}
