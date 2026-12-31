package com.vitrina.settings;

import java.util.Map;

// Editable store settings (admin request). Every field is optional.
public record SettingsRequest(
        String whatsappNumber,
        String metaPixelId,
        Map<String, String> legalName,
        Map<String, String> legalAddress,
        String contactEmail,
        Map<String, String> retentionPeriod,
        String cndpNumber,
        Map<String, String> heroEyebrow,
        Map<String, String> heroTitle,
        Map<String, String> heroDescription,
        Map<String, String> heroStat1Value,
        Map<String, String> heroStat1Label,
        Map<String, String> heroStat2Value,
        Map<String, String> heroStat2Label,
        Map<String, String> heroStat3Value,
        Map<String, String> heroStat3Label,
        Map<String, String> craftTitle,
        Map<String, String> craftBody,
        Map<String, String> closingTitle,
        Map<String, String> closingBody
) {
}
