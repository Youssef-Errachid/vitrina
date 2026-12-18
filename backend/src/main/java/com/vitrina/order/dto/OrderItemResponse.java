package com.vitrina.order.dto;

import java.math.BigDecimal;
import java.util.Map;

public record OrderItemResponse(
        Long productId,
        String productSlug,
        Map<String, String> productNames,
        int quantity,
        BigDecimal unitPrice,
        BigDecimal lineTotal) {
}
