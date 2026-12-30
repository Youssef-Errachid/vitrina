package com.vitrina.order.tracking;

import java.math.BigDecimal;

// Published inside the order transaction and consumed after commit.
public record OrderSavedEvent(
        Long orderId,
        Long productId,
        BigDecimal total,
        String phone,
        String city,
        String eventId,
        boolean consent,
        String fbp,
        String fbc,
        String eventSourceUrl,
        String fbclid,
        String clientIpAddress,
        String clientUserAgent) {
}
