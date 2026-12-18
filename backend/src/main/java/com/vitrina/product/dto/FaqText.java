package com.vitrina.product.dto;

import jakarta.validation.constraints.*;

// One FAQ entry in one language.
public record FaqText(
        @NotBlank @Size(max = 500) String question,
        @NotBlank @Size(max = 10000) String answer) {
}
