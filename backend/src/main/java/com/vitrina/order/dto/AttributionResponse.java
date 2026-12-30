package com.vitrina.order.dto;

// Attribution captured from the ad click URL; admin-only.
public record AttributionResponse(
        String utmSource,
        String utmMedium,
        String utmCampaign,
        String utmContent,
        String utmTerm,
        String fbclid) {
}
