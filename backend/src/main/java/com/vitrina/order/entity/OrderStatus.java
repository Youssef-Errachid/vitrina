package com.vitrina.order.entity;

import java.util.Map;
import java.util.Set;

// Allowed moves follow docs/design/uml.md (order statuses).
public enum OrderStatus {
    NEW,
    NO_ANSWER,
    CONFIRMED,
    SHIPPED,
    DELIVERED,
    CANCELLED,
    RETURNED;

    private static final Map<OrderStatus, Set<OrderStatus>> NEXT = Map.of(
            NEW, Set.of(NO_ANSWER, CONFIRMED, CANCELLED),
            NO_ANSWER, Set.of(CONFIRMED, CANCELLED),
            CONFIRMED, Set.of(SHIPPED, CANCELLED),
            SHIPPED, Set.of(DELIVERED, RETURNED),
            DELIVERED, Set.of(RETURNED),
            CANCELLED, Set.of(),
            RETURNED, Set.of());

    public boolean canMoveTo(OrderStatus next) {
        return NEXT.get(this).contains(next);
    }
}
