package com.vitrina.settings;

import java.util.LinkedHashMap;
import java.util.Map;

// Store settings returned to admins and visitors alike (nothing secret is stored).
public record SettingsResponse(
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
    public static SettingsResponse fromEntity(Settings s) {
        return new SettingsResponse(
                s.getWhatsappNumber(), s.getMetaPixelId(),
                names(s.getLegalNameAr(), s.getLegalNameFr(), s.getLegalNameEn()),
                names(s.getLegalAddressAr(), s.getLegalAddressFr(), s.getLegalAddressEn()),
                s.getContactEmail(),
                names(s.getRetentionPeriodAr(), s.getRetentionPeriodFr(), s.getRetentionPeriodEn()),
                s.getCndpNumber(),
                names(s.getHeroEyebrowAr(), s.getHeroEyebrowFr(), s.getHeroEyebrowEn()),
                names(s.getHeroTitleAr(), s.getHeroTitleFr(), s.getHeroTitleEn()),
                names(s.getHeroDescriptionAr(), s.getHeroDescriptionFr(), s.getHeroDescriptionEn()),
                names(s.getHeroStat1ValueAr(), s.getHeroStat1ValueFr(), s.getHeroStat1ValueEn()),
                names(s.getHeroStat1LabelAr(), s.getHeroStat1LabelFr(), s.getHeroStat1LabelEn()),
                names(s.getHeroStat2ValueAr(), s.getHeroStat2ValueFr(), s.getHeroStat2ValueEn()),
                names(s.getHeroStat2LabelAr(), s.getHeroStat2LabelFr(), s.getHeroStat2LabelEn()),
                names(s.getHeroStat3ValueAr(), s.getHeroStat3ValueFr(), s.getHeroStat3ValueEn()),
                names(s.getHeroStat3LabelAr(), s.getHeroStat3LabelFr(), s.getHeroStat3LabelEn()),
                names(s.getCraftTitleAr(), s.getCraftTitleFr(), s.getCraftTitleEn()),
                names(s.getCraftBodyAr(), s.getCraftBodyFr(), s.getCraftBodyEn()),
                names(s.getClosingTitleAr(), s.getClosingTitleFr(), s.getClosingTitleEn()),
                names(s.getClosingBodyAr(), s.getClosingBodyFr(), s.getClosingBodyEn())
        );
    }

    private static Map<String, String> names(String ar, String fr, String en) {
        Map<String, String> map = new LinkedHashMap<>();
        map.put("ar", ar == null ? "" : ar);
        map.put("fr", fr == null ? "" : fr);
        map.put("en", en == null ? "" : en);
        return map;
    }
}
