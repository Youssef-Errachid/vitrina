package com.vitrina.order.dto;

import jakarta.validation.constraints.*;

// The client sends only the product and quantity; the server reads the price (docs/design/uml.md).
public record OrderRequest(
        @NotNull Long productId,
        @NotNull @Min(1) @Max(100) Integer quantity,
        @NotBlank @Size(max = 150) String customerName,
        @NotBlank @Pattern(regexp = "^\\+?[0-9][0-9 .-]{7,24}$", message = "must be a valid phone number")
        String phone,
        @NotBlank @Size(max = 100) String city,
        @NotBlank @Size(max = 500) String address) {
}
