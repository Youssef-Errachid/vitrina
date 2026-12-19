package com.vitrina.product.dto;

import jakarta.validation.constraints.*;

// A customer review written as the customer said it (not translated).
public record ReviewRequest(
        @NotBlank @Size(max = 100) String author,
        @Size(max = 100) String city,
        @NotNull @Min(1) @Max(5) Integer rating,
        @NotBlank @Size(max = 1000) String body) {
}
