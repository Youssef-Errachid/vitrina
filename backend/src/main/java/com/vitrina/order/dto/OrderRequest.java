package com.vitrina.order.dto;

import jakarta.validation.constraints.*;

// The client sends only the product and quantity; the server reads the price (docs/design/uml.md).
// attribution and tracking fields are optional; values are cleaned server-side and never reject an order.
public record OrderRequest(
        @NotNull Long productId,
        @NotNull @Min(1) @Max(100) Integer quantity,
        @NotBlank @Size(max = 150) String customerName,
        @NotBlank String phone,
        @NotBlank @Size(max = 100) String city,
        @Size(max = 500) String address,
        String lang,
        AttributionRequest attribution,
        String eventId,
        Boolean consent,
        String fbp,
        String fbc,
        String pageUrl) {

    public record AttributionRequest(
            String utmSource,
            String utmMedium,
            String utmCampaign,
            String utmContent,
            String utmTerm,
            String fbclid) {
    }
}
