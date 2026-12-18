package com.vitrina.category.dto;

import jakarta.validation.constraints.*;

import java.util.Map;

public record CategoryRequest(
        @NotBlank @Size(max = 150)
        @Pattern(regexp = "^[a-z0-9]+(?:-[a-z0-9]+)*$", message = "must be lowercase letters, digits and dashes")
        String slug,
        @NotNull Map<@NotBlank @Size(max = 2) String, @NotBlank @Size(max = 150) String> names) {
}