package com.vitrina.product.dto;

import com.vitrina.product.entity.ProductStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

// Every map is keyed by language and must contain exactly ar, fr and en (checked in ProductService).
// reviews, relatedIds and showOnHome are optional: null keeps what the product already has
// (older clients don't send them); null showOnHome on create means false.
public record ProductRequest(
        @NotNull Long categoryId,
        @NotNull Long templateId,
        @NotBlank @Size(max = 150)
        @Pattern(regexp = "^[a-z0-9]+(?:-[a-z0-9]+)*$", message = "must be lowercase letters, digits and dashes")
        String slug,
        @NotNull @Positive @Digits(integer = 8, fraction = 2) BigDecimal price,
        @Positive @Digits(integer = 8, fraction = 2) BigDecimal oldPrice,
        @NotNull ProductStatus status,
        @NotNull Map<@NotBlank @Size(max = 2) String, @NotNull @Valid ProductText> translations,
        @NotNull List<@NotNull Map<@NotBlank @Size(max = 2) String, @NotBlank @Size(max = 500) String>> features,
        @NotNull List<@NotNull Map<@NotBlank @Size(max = 2) String, @NotNull @Valid FaqText>> faqs,
        @Valid ThemeConfig theme, // optional: null = template defaults
        @Size(max = 20) List<@NotNull @Valid ReviewRequest> reviews,
        @Size(max = 8) List<@NotNull Long> relatedIds,
        Boolean showOnHome) {
}
