package com.vitrina.order.dto;

import com.vitrina.order.entity.OrderStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

// Public order confirmation: same fields as the admin order, without attribution or tracking data.
public record PublicOrderResponse(
        Long id,
        String customerName,
        String phone,
        String city,
        String address,
        OrderStatus status,
        LocalDateTime createdAt,
        List<OrderItemResponse> items,
        BigDecimal total) {

    public static PublicOrderResponse from(OrderResponse order) {
        return new PublicOrderResponse(order.id(), order.customerName(), order.phone(), order.city(),
                order.address(), order.status(), order.createdAt(), order.items(), order.total());
    }
}
