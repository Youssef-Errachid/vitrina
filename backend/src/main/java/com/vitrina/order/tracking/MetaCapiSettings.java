package com.vitrina.order.tracking;

import com.vitrina.settings.SettingsService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

// Meta Conversions API configuration. The pixel id comes from the store settings
// (editable in /admin/settings), falling back to the META_PIXEL_ID environment
// variable when the setting is empty. Empty pixel id or token silently disables sending.
@Component
public class MetaCapiSettings {

    private final SettingsService settings;
    private final String fallbackPixelId;
    private final String accessToken;
    private final String graphApiVersion;
    private final String testEventCode;

    public MetaCapiSettings(SettingsService settings,
                            @Value("${app.meta.pixel-id:}") String fallbackPixelId,
                            @Value("${app.meta.capi-access-token:}") String accessToken,
                            @Value("${app.meta.graph-api-version:v23.0}") String graphApiVersion,
                            @Value("${app.meta.test-event-code:}") String testEventCode) {
        this.settings = settings;
        this.fallbackPixelId = fallbackPixelId == null ? "" : fallbackPixelId.trim();
        this.accessToken = accessToken == null ? "" : accessToken.trim();
        this.graphApiVersion = graphApiVersion == null || graphApiVersion.isBlank()
                ? "v23.0" : graphApiVersion.trim();
        this.testEventCode = testEventCode == null ? "" : testEventCode.trim();
    }

    public String pixelId() {
        String fromSettings = settings.getSettings().getMetaPixelId();
        return fromSettings != null && !fromSettings.isBlank() ? fromSettings.trim() : fallbackPixelId;
    }

    public String accessToken() { return accessToken; }
    public String graphApiVersion() { return graphApiVersion; }
    public String testEventCode() { return testEventCode; }

    public boolean enabled() {
        return !pixelId().isEmpty() && !accessToken.isEmpty();
    }
}
