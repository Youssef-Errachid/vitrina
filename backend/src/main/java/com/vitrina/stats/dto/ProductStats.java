package com.vitrina.stats.dto;

import com.vitrina.product.entity.ProductStatus;

import java.util.Map;

// conversionRate = orders / visits (0.25 = 25%), null when there were no visits.
public record ProductStats(
        Long productId,
        String slug,
        Map<String, String> names,
        ProductStatus status,
        long visits,
        long orders,
        long units,
        Double conversionRate) {
}
