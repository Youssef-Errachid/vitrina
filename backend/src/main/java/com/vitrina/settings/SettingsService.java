package com.vitrina.settings;

import com.vitrina.order.phone.MoroccanPhone;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.regex.Pattern;

// Creates (if missing), reads and updates the single settings row. Updating
// evicts the public settings cache once the transaction has committed.
@Service
public class SettingsService {

    private static final long ID = 1L;
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    public static final int MAX_WHATSAPP = 50;
    public static final int MAX_PIXEL = 100;
    public static final int MAX_EMAIL = 255;
    public static final int MAX_CNDP = 50;
    public static final int MAX_SHORT = 300;
    public static final int MAX_MEDIUM = 500;
    public static final int MAX_ADDRESS = 1000;
    public static final int MAX_DESCRIPTION = 2000;
    public static final int MAX_BODY = 4000;

    private final SettingsRepository settings;
    private final SettingsCache cache;

    public SettingsService(SettingsRepository settings, SettingsCache cache) {
        this.settings = settings;
        this.cache = cache;
    }

    // The settings row is a singleton. Returns it, inserting a blank row first if needed.
    @Transactional
    public Settings getSettings() {
        return settings.findById(ID).orElseGet(() -> {
            Settings s = new Settings();
            s.setId(ID);
            return settings.save(s);
        });
    }

    // Public subset: everything stored is store data, no secrets.
    public SettingsResponse publicSettings() {
        return cache.get("public", SettingsResponse.class,
                () -> SettingsResponse.fromEntity(getSettings()));
    }

    // Admin view, same shape as public.
    public SettingsResponse adminSettings() {
        return publicSettings();
    }

    @Transactional
    public SettingsResponse update(SettingsRequest request) {
        Settings s = settings.findById(ID).orElseGet(() -> {
            Settings created = new Settings();
            created.setId(ID);
            return created;
        });

        if (request.whatsappNumber() != null) {
            String raw = request.whatsappNumber().trim();
            if (!raw.isEmpty()) {
                if (raw.length() > MAX_WHATSAPP) {
                    throw badRequest("whatsappNumber is too long");
                }
                String normalized = MoroccanPhone.normalize(raw).orElse(null);
                if (normalized == null) {
                    throw badRequest("whatsappNumber must be a valid Moroccan phone number");
                }
                s.setWhatsappNumber(normalized);
            } else {
                s.setWhatsappNumber(null);
            }
        }
        if (request.metaPixelId() != null) {
            String raw = request.metaPixelId().trim();
            if (!raw.isEmpty()) {
                if (raw.length() > MAX_PIXEL) {
                    throw badRequest("metaPixelId is too long");
                }
                if (!raw.matches("\\d+")) {
                    throw badRequest("metaPixelId must contain digits only");
                }
            }
            s.setMetaPixelId(raw.isEmpty() ? null : raw);
        }
        if (request.legalName() != null) {
            s.setLegalNameAr(checked(request.legalName().get("ar"), MAX_MEDIUM, "legalName.ar"));
            s.setLegalNameFr(checked(request.legalName().get("fr"), MAX_MEDIUM, "legalName.fr"));
            s.setLegalNameEn(checked(request.legalName().get("en"), MAX_MEDIUM, "legalName.en"));
        }
        if (request.legalAddress() != null) {
            s.setLegalAddressAr(checked(request.legalAddress().get("ar"), MAX_ADDRESS, "legalAddress.ar"));
            s.setLegalAddressFr(checked(request.legalAddress().get("fr"), MAX_ADDRESS, "legalAddress.fr"));
            s.setLegalAddressEn(checked(request.legalAddress().get("en"), MAX_ADDRESS, "legalAddress.en"));
        }
        if (request.contactEmail() != null) {
            String raw = request.contactEmail().trim();
            if (!raw.isEmpty()) {
                if (raw.length() > MAX_EMAIL) {
                    throw badRequest("contactEmail is too long");
                }
                if (!EMAIL.matcher(raw).matches()) {
                    throw badRequest("contactEmail must be a valid email address");
                }
            }
            s.setContactEmail(raw.isEmpty() ? null : raw);
        }
        if (request.retentionPeriod() != null) {
            s.setRetentionPeriodAr(checked(request.retentionPeriod().get("ar"), MAX_MEDIUM, "retentionPeriod.ar"));
            s.setRetentionPeriodFr(checked(request.retentionPeriod().get("fr"), MAX_MEDIUM, "retentionPeriod.fr"));
            s.setRetentionPeriodEn(checked(request.retentionPeriod().get("en"), MAX_MEDIUM, "retentionPeriod.en"));
        }
        if (request.cndpNumber() != null) {
            s.setCndpNumber(checked(request.cndpNumber(), MAX_CNDP, "cndpNumber"));
        }
        if (request.heroEyebrow() != null) {
            s.setHeroEyebrowAr(checked(request.heroEyebrow().get("ar"), MAX_SHORT, "heroEyebrow.ar"));
            s.setHeroEyebrowFr(checked(request.heroEyebrow().get("fr"), MAX_SHORT, "heroEyebrow.fr"));
            s.setHeroEyebrowEn(checked(request.heroEyebrow().get("en"), MAX_SHORT, "heroEyebrow.en"));
        }
        if (request.heroTitle() != null) {
            s.setHeroTitleAr(checked(request.heroTitle().get("ar"), MAX_SHORT, "heroTitle.ar"));
            s.setHeroTitleFr(checked(request.heroTitle().get("fr"), MAX_SHORT, "heroTitle.fr"));
            s.setHeroTitleEn(checked(request.heroTitle().get("en"), MAX_SHORT, "heroTitle.en"));
        }
        if (request.heroDescription() != null) {
            s.setHeroDescriptionAr(checked(request.heroDescription().get("ar"), MAX_DESCRIPTION, "heroDescription.ar"));
            s.setHeroDescriptionFr(checked(request.heroDescription().get("fr"), MAX_DESCRIPTION, "heroDescription.fr"));
            s.setHeroDescriptionEn(checked(request.heroDescription().get("en"), MAX_DESCRIPTION, "heroDescription.en"));
        }
        if (request.heroStat1Value() != null) {
            s.setHeroStat1ValueAr(checked(request.heroStat1Value().get("ar"), 100, "heroStat1Value.ar"));
            s.setHeroStat1ValueFr(checked(request.heroStat1Value().get("fr"), 100, "heroStat1Value.fr"));
            s.setHeroStat1ValueEn(checked(request.heroStat1Value().get("en"), 100, "heroStat1Value.en"));
        }
        if (request.heroStat1Label() != null) {
            s.setHeroStat1LabelAr(checked(request.heroStat1Label().get("ar"), MAX_SHORT, "heroStat1Label.ar"));
            s.setHeroStat1LabelFr(checked(request.heroStat1Label().get("fr"), MAX_SHORT, "heroStat1Label.fr"));
            s.setHeroStat1LabelEn(checked(request.heroStat1Label().get("en"), MAX_SHORT, "heroStat1Label.en"));
        }
        if (request.heroStat2Value() != null) {
            s.setHeroStat2ValueAr(checked(request.heroStat2Value().get("ar"), 100, "heroStat2Value.ar"));
            s.setHeroStat2ValueFr(checked(request.heroStat2Value().get("fr"), 100, "heroStat2Value.fr"));
            s.setHeroStat2ValueEn(checked(request.heroStat2Value().get("en"), 100, "heroStat2Value.en"));
        }
        if (request.heroStat2Label() != null) {
            s.setHeroStat2LabelAr(checked(request.heroStat2Label().get("ar"), MAX_SHORT, "heroStat2Label.ar"));
            s.setHeroStat2LabelFr(checked(request.heroStat2Label().get("fr"), MAX_SHORT, "heroStat2Label.fr"));
            s.setHeroStat2LabelEn(checked(request.heroStat2Label().get("en"), MAX_SHORT, "heroStat2Label.en"));
        }
        if (request.heroStat3Value() != null) {
            s.setHeroStat3ValueAr(checked(request.heroStat3Value().get("ar"), 100, "heroStat3Value.ar"));
            s.setHeroStat3ValueFr(checked(request.heroStat3Value().get("fr"), 100, "heroStat3Value.fr"));
            s.setHeroStat3ValueEn(checked(request.heroStat3Value().get("en"), 100, "heroStat3Value.en"));
        }
        if (request.heroStat3Label() != null) {
            s.setHeroStat3LabelAr(checked(request.heroStat3Label().get("ar"), MAX_SHORT, "heroStat3Label.ar"));
            s.setHeroStat3LabelFr(checked(request.heroStat3Label().get("fr"), MAX_SHORT, "heroStat3Label.fr"));
            s.setHeroStat3LabelEn(checked(request.heroStat3Label().get("en"), MAX_SHORT, "heroStat3Label.en"));
        }
        if (request.craftTitle() != null) {
            s.setCraftTitleAr(checked(request.craftTitle().get("ar"), MAX_SHORT, "craftTitle.ar"));
            s.setCraftTitleFr(checked(request.craftTitle().get("fr"), MAX_SHORT, "craftTitle.fr"));
            s.setCraftTitleEn(checked(request.craftTitle().get("en"), MAX_SHORT, "craftTitle.en"));
        }
        if (request.craftBody() != null) {
            s.setCraftBodyAr(checked(request.craftBody().get("ar"), MAX_BODY, "craftBody.ar"));
            s.setCraftBodyFr(checked(request.craftBody().get("fr"), MAX_BODY, "craftBody.fr"));
            s.setCraftBodyEn(checked(request.craftBody().get("en"), MAX_BODY, "craftBody.en"));
        }
        if (request.closingTitle() != null) {
            s.setClosingTitleAr(checked(request.closingTitle().get("ar"), MAX_SHORT, "closingTitle.ar"));
            s.setClosingTitleFr(checked(request.closingTitle().get("fr"), MAX_SHORT, "closingTitle.fr"));
            s.setClosingTitleEn(checked(request.closingTitle().get("en"), MAX_SHORT, "closingTitle.en"));
        }
        if (request.closingBody() != null) {
            s.setClosingBodyAr(checked(request.closingBody().get("ar"), MAX_BODY, "closingBody.ar"));
            s.setClosingBodyFr(checked(request.closingBody().get("fr"), MAX_BODY, "closingBody.fr"));
            s.setClosingBodyEn(checked(request.closingBody().get("en"), MAX_BODY, "closingBody.en"));
        }

        settings.save(s);

        // Evict after commit so a reader can't re-cache the old settings.
        cache.evictAfterCommit();

        return SettingsResponse.fromEntity(s);
    }

    private static String checked(String value, int max, String field) {
        if (value == null) return null;
        String trimmed = value.trim();
        if (trimmed.length() > max) {
            throw badRequest(field + " is too long (max " + max + " characters)");
        }
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
