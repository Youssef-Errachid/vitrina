package com.vitrina.product.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.Map;

// Template configuration, stored as JSON in product.theme_config (cahier §5). It never holds product content.
// primaryColor null = the template's own colour. showReviews/showRelated null = shown (older rows lack them).
// options: per-template display options keyed by template code, e.g. {"marketplace": {"gallery": "grid"}}.
// Each template keeps its own entry, so switching templates and back restores its options.
public record ThemeConfig(
        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "must be a colour like #1a2b3c") String primaryColor,
        boolean showDescription,
        boolean showFeatures,
        boolean showFaq,
        Boolean showReviews,
        Boolean showRelated,
        @Size(max = 20)
        Map<@Pattern(regexp = "^[a-z0-9-]{1,50}$") String,
            @Valid @NotNull @Size(max = 20)
            Map<@Pattern(regexp = "^[a-zA-Z0-9]{1,40}$") String, @NotNull @Size(max = 100) String>> options) {

    // Shape used before the template system (kept for existing code and tests).
    public ThemeConfig(String primaryColor, boolean showDescription, boolean showFeatures, boolean showFaq) {
        this(primaryColor, showDescription, showFeatures, showFaq, null, null, null);
    }
}
