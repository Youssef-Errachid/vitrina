package com.vitrina.order.dto;

import com.vitrina.order.entity.OrderStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Long id,
        String customerName,
        String phone,
        String city,
        String address,
        OrderStatus status,
        LocalDateTime createdAt,
        List<OrderItemResponse> items,
        BigDecimal total,
        AttributionResponse attribution,
        String lang,
        String note,
        Long duplicateOfOrderId) {
}
