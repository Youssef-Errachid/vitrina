package com.vitrina.product.dto;

import com.vitrina.media.dto.MediaResponse;
import com.vitrina.product.entity.ProductStatus;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

// Full product, used by the product page and the admin form.
public record ProductResponse(
        Long id,
        String slug,
        BigDecimal price,
        BigDecimal oldPrice,
        ProductStatus status,
        Long categoryId,
        Long templateId,
        String templateCode,
        Map<String, ProductText> translations,
        List<FeatureResponse> features,
        List<FaqResponse> faqs,
        List<MediaResponse> media,
        ThemeConfig theme) {
}
