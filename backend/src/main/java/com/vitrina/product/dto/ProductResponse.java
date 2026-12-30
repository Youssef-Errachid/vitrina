package com.vitrina.product.dto;

import com.vitrina.media.dto.MediaResponse;
import com.vitrina.product.entity.ProductStatus;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

// Full product, used by the product page and the admin form.
// relatedIds: the admin's choice. related: what the page shows (published products only,
// in the chosen order; empty when the admin chose none).
public record ProductResponse(
        Long id,
        String slug,
        BigDecimal price,
        BigDecimal oldPrice,
        ProductStatus status,
        boolean showOnHome,
        Long categoryId,
        Long templateId,
        String templateCode,
        Map<String, ProductText> translations,
        List<FeatureResponse> features,
        List<FaqResponse> faqs,
        List<MediaResponse> media,
        ThemeConfig theme,
        List<ReviewResponse> reviews,
        List<Long> relatedIds,
        List<ProductSummaryResponse> related) {

    public ProductResponse withRelated(List<ProductSummaryResponse> related) {
        return new ProductResponse(id, slug, price, oldPrice, status, showOnHome, categoryId, templateId, templateCode,
                translations, features, faqs, media, theme, reviews, relatedIds, related);
    }
}
