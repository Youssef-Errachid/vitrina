package com.vitrina.order;

import com.vitrina.order.notification.OrderNotificationEvent;
import com.vitrina.order.tracking.OrderSavedEvent;

// Combined post-commit event so both background tasks can be started and awaited together.
public record OrderPlacedEvent(OrderSavedEvent tracking, OrderNotificationEvent notification) {
}
