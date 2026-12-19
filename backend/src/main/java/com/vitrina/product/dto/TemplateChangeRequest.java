package com.vitrina.product.dto;

import jakarta.validation.constraints.NotNull;

// Switches the landing-page template only; no product data is sent or changed.
public record TemplateChangeRequest(@NotNull Long templateId) {
}
