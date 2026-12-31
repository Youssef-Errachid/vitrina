package com.vitrina.order.notification;

import java.math.BigDecimal;
import java.util.Map;

// Notification payload: never contains the customer's name, phone or address.
public record OrderNotificationEvent(
        Long orderId,
        Map<String, String> productNames,
        int quantity,
        BigDecimal total,
        String city,
        String campaign,
        Long duplicateOfOrderId) {
}
