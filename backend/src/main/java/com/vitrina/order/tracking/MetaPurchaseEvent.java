package com.vitrina.order.tracking;

import java.math.BigDecimal;

// One server-side Purchase event ready for the Meta Conversions API.
// Hashes are lowercase SHA-256 hex; fbp/fbc/ip/user-agent stay unhashed.
public record MetaPurchaseEvent(
        String eventName,
        long eventTime,
        String eventId,
        String actionSource,
        String eventSourceUrl,
        String phoneHash,
        String cityHash,
        String clientIpAddress,
        String clientUserAgent,
        String fbp,
        String fbc,
        BigDecimal value,
        String currency,
        String contentId,
        String orderId) {
}
