package com.vitrina.order.tracking;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

// Meta Conversions API configuration. Empty pixel id or token silently disables sending.
@Component
public class MetaCapiSettings {

    private final String pixelId;
    private final String accessToken;
    private final String graphApiVersion;
    private final String testEventCode;

    public MetaCapiSettings(
            @Value("${app.meta.pixel-id:}") String pixelId,
            @Value("${app.meta.capi-access-token:}") String accessToken,
            @Value("${app.meta.graph-api-version:v23.0}") String graphApiVersion,
            @Value("${app.meta.test-event-code:}") String testEventCode) {
        this.pixelId = pixelId == null ? "" : pixelId.trim();
        this.accessToken = accessToken == null ? "" : accessToken.trim();
        this.graphApiVersion = graphApiVersion == null || graphApiVersion.isBlank()
                ? "v23.0" : graphApiVersion.trim();
        this.testEventCode = testEventCode == null ? "" : testEventCode.trim();
    }

    public String pixelId() {
        return pixelId;
    }

    public String accessToken() {
        return accessToken;
    }

    public String graphApiVersion() {
        return graphApiVersion;
    }

    public String testEventCode() {
        return testEventCode;
    }

    public boolean enabled() {
        return !pixelId.isEmpty() && !accessToken.isEmpty();
    }
}
