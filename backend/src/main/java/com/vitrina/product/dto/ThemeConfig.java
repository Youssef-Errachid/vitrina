package com.vitrina.product.dto;

import jakarta.validation.constraints.Pattern;

// Per-product template options, stored as JSON in product.theme_config (cahier §5).
// primaryColor null = the template's own colour.
public record ThemeConfig(
        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "must be a colour like #1a2b3c") String primaryColor,
        boolean showDescription,
        boolean showFeatures,
        boolean showFaq) {
}
