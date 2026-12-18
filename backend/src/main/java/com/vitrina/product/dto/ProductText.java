package com.vitrina.product.dto;

import jakarta.validation.constraints.*;

// Name and description of a product in one language.
public record ProductText(
        @NotBlank @Size(max = 200) String name,
        @Size(max = 10000) String description) {
}
