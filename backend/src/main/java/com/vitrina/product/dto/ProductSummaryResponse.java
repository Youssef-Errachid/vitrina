package com.vitrina.product.dto;

import com.vitrina.product.entity.ProductStatus;

import java.math.BigDecimal;
import java.util.Map;

// Light version for lists (home page and admin table); imageUrl is the first image, or null.
// templateCode: shown in the admin list.
public record ProductSummaryResponse(
        Long id,
        String slug,
        BigDecimal price,
        BigDecimal oldPrice,
        ProductStatus status,
        boolean showOnHome,
        Long categoryId,
        Map<String, String> categoryNames,
        Map<String, String> names,
        String imageUrl,
        String templateCode) {
}

