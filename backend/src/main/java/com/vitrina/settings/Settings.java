package com.vitrina.settings;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// Singleton store settings (one row, id = 1). Editable by admins in /admin/settings,
// visible to visitors through GET /api/public/settings. Every value is optional.
// No secrets are ever stored here.
@Entity
@Table(name = "store_settings")
public class Settings {

    @Id
    private Long id;

    // Contact & ads
    @Column(length = 50)
    private String whatsappNumber;

    @Column(length = 100)
    private String metaPixelId;

    // Legal information (ar / fr / en)
    @Column(length = 500)
    private String legalNameAr;
    @Column(length = 500)
    private String legalNameFr;
    @Column(length = 500)
    private String legalNameEn;

    @Column(columnDefinition = "TEXT")
    private String legalAddressAr;
    @Column(columnDefinition = "TEXT")
    private String legalAddressFr;
    @Column(columnDefinition = "TEXT")
    private String legalAddressEn;

    @Column(length = 255)
    private String contactEmail;

    @Column(length = 500)
    private String retentionPeriodAr;
    @Column(length = 500)
    private String retentionPeriodFr;
    @Column(length = 500)
    private String retentionPeriodEn;

    @Column(length = 50)
    private String cndpNumber;

    // Landing page hero
    @Column(length = 300)
    private String heroEyebrowAr;
    @Column(length = 300)
    private String heroEyebrowFr;
    @Column(length = 300)
    private String heroEyebrowEn;

    @Column(length = 300)
    private String heroTitleAr;
    @Column(length = 300)
    private String heroTitleFr;
    @Column(length = 300)
    private String heroTitleEn;

    @Column(columnDefinition = "TEXT")
    private String heroDescriptionAr;
    @Column(columnDefinition = "TEXT")
    private String heroDescriptionFr;
    @Column(columnDefinition = "TEXT")
    private String heroDescriptionEn;

    @Column(length = 100)
    private String heroStat1ValueAr;
    @Column(length = 100)
    private String heroStat1ValueFr;
    @Column(length = 100)
    private String heroStat1ValueEn;

    @Column(length = 300)
    private String heroStat1LabelAr;
    @Column(length = 300)
    private String heroStat1LabelFr;
    @Column(length = 300)
    private String heroStat1LabelEn;

    @Column(length = 100)
    private String heroStat2ValueAr;
    @Column(length = 100)
    private String heroStat2ValueFr;
    @Column(length = 100)
    private String heroStat2ValueEn;

    @Column(length = 300)
    private String heroStat2LabelAr;
    @Column(length = 300)
    private String heroStat2LabelFr;
    @Column(length = 300)
    private String heroStat2LabelEn;

    @Column(length = 100)
    private String heroStat3ValueAr;
    @Column(length = 100)
    private String heroStat3ValueFr;
    @Column(length = 100)
    private String heroStat3ValueEn;

    @Column(length = 300)
    private String heroStat3LabelAr;
    @Column(length = 300)
    private String heroStat3LabelFr;
    @Column(length = 300)
    private String heroStat3LabelEn;

    // Craft section
    @Column(length = 300)
    private String craftTitleAr;
    @Column(length = 300)
    private String craftTitleFr;
    @Column(length = 300)
    private String craftTitleEn;

    @Column(columnDefinition = "TEXT")
    private String craftBodyAr;
    @Column(columnDefinition = "TEXT")
    private String craftBodyFr;
    @Column(columnDefinition = "TEXT")
    private String craftBodyEn;

    // Closing banner
    @Column(length = 300)
    private String closingTitleAr;
    @Column(length = 300)
    private String closingTitleFr;
    @Column(length = 300)
    private String closingTitleEn;

    @Column(columnDefinition = "TEXT")
    private String closingBodyAr;
    @Column(columnDefinition = "TEXT")
    private String closingBodyFr;
    @Column(columnDefinition = "TEXT")
    private String closingBodyEn;

    public Settings() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getWhatsappNumber() { return whatsappNumber; }
    public void setWhatsappNumber(String whatsappNumber) { this.whatsappNumber = whatsappNumber; }

    public String getMetaPixelId() { return metaPixelId; }
    public void setMetaPixelId(String metaPixelId) { this.metaPixelId = metaPixelId; }

    public String getLegalNameAr() { return legalNameAr; }
    public void setLegalNameAr(String legalNameAr) { this.legalNameAr = legalNameAr; }
    public String getLegalNameFr() { return legalNameFr; }
    public void setLegalNameFr(String legalNameFr) { this.legalNameFr = legalNameFr; }
    public String getLegalNameEn() { return legalNameEn; }
    public void setLegalNameEn(String legalNameEn) { this.legalNameEn = legalNameEn; }

    public String getLegalAddressAr() { return legalAddressAr; }
    public void setLegalAddressAr(String legalAddressAr) { this.legalAddressAr = legalAddressAr; }
    public String getLegalAddressFr() { return legalAddressFr; }
    public void setLegalAddressFr(String legalAddressFr) { this.legalAddressFr = legalAddressFr; }
    public String getLegalAddressEn() { return legalAddressEn; }
    public void setLegalAddressEn(String legalAddressEn) { this.legalAddressEn = legalAddressEn; }

    public String getContactEmail() { return contactEmail; }
    public void setContactEmail(String contactEmail) { this.contactEmail = contactEmail; }

    public String getRetentionPeriodAr() { return retentionPeriodAr; }
    public void setRetentionPeriodAr(String retentionPeriodAr) { this.retentionPeriodAr = retentionPeriodAr; }
    public String getRetentionPeriodFr() { return retentionPeriodFr; }
    public void setRetentionPeriodFr(String retentionPeriodFr) { this.retentionPeriodFr = retentionPeriodFr; }
    public String getRetentionPeriodEn() { return retentionPeriodEn; }
    public void setRetentionPeriodEn(String retentionPeriodEn) { this.retentionPeriodEn = retentionPeriodEn; }

    public String getCndpNumber() { return cndpNumber; }
    public void setCndpNumber(String cndpNumber) { this.cndpNumber = cndpNumber; }

    public String getHeroEyebrowAr() { return heroEyebrowAr; }
    public void setHeroEyebrowAr(String heroEyebrowAr) { this.heroEyebrowAr = heroEyebrowAr; }
    public String getHeroEyebrowFr() { return heroEyebrowFr; }
    public void setHeroEyebrowFr(String heroEyebrowFr) { this.heroEyebrowFr = heroEyebrowFr; }
    public String getHeroEyebrowEn() { return heroEyebrowEn; }
    public void setHeroEyebrowEn(String heroEyebrowEn) { this.heroEyebrowEn = heroEyebrowEn; }

    public String getHeroTitleAr() { return heroTitleAr; }
    public void setHeroTitleAr(String heroTitleAr) { this.heroTitleAr = heroTitleAr; }
    public String getHeroTitleFr() { return heroTitleFr; }
    public void setHeroTitleFr(String heroTitleFr) { this.heroTitleFr = heroTitleFr; }
    public String getHeroTitleEn() { return heroTitleEn; }
    public void setHeroTitleEn(String heroTitleEn) { this.heroTitleEn = heroTitleEn; }

    public String getHeroDescriptionAr() { return heroDescriptionAr; }
    public void setHeroDescriptionAr(String heroDescriptionAr) { this.heroDescriptionAr = heroDescriptionAr; }
    public String getHeroDescriptionFr() { return heroDescriptionFr; }
    public void setHeroDescriptionFr(String heroDescriptionFr) { this.heroDescriptionFr = heroDescriptionFr; }
    public String getHeroDescriptionEn() { return heroDescriptionEn; }
    public void setHeroDescriptionEn(String heroDescriptionEn) { this.heroDescriptionEn = heroDescriptionEn; }

    public String getHeroStat1ValueAr() { return heroStat1ValueAr; }
    public void setHeroStat1ValueAr(String heroStat1ValueAr) { this.heroStat1ValueAr = heroStat1ValueAr; }
    public String getHeroStat1ValueFr() { return heroStat1ValueFr; }
    public void setHeroStat1ValueFr(String heroStat1ValueFr) { this.heroStat1ValueFr = heroStat1ValueFr; }
    public String getHeroStat1ValueEn() { return heroStat1ValueEn; }
    public void setHeroStat1ValueEn(String heroStat1ValueEn) { this.heroStat1ValueEn = heroStat1ValueEn; }

    public String getHeroStat1LabelAr() { return heroStat1LabelAr; }
    public void setHeroStat1LabelAr(String heroStat1LabelAr) { this.heroStat1LabelAr = heroStat1LabelAr; }
    public String getHeroStat1LabelFr() { return heroStat1LabelFr; }
    public void setHeroStat1LabelFr(String heroStat1LabelFr) { this.heroStat1LabelFr = heroStat1LabelFr; }
    public String getHeroStat1LabelEn() { return heroStat1LabelEn; }
    public void setHeroStat1LabelEn(String heroStat1LabelEn) { this.heroStat1LabelEn = heroStat1LabelEn; }

    public String getHeroStat2ValueAr() { return heroStat2ValueAr; }
    public void setHeroStat2ValueAr(String heroStat2ValueAr) { this.heroStat2ValueAr = heroStat2ValueAr; }
    public String getHeroStat2ValueFr() { return heroStat2ValueFr; }
    public void setHeroStat2ValueFr(String heroStat2ValueFr) { this.heroStat2ValueFr = heroStat2ValueFr; }
    public String getHeroStat2ValueEn() { return heroStat2ValueEn; }
    public void setHeroStat2ValueEn(String heroStat2ValueEn) { this.heroStat2ValueEn = heroStat2ValueEn; }

    public String getHeroStat2LabelAr() { return heroStat2LabelAr; }
    public void setHeroStat2LabelAr(String heroStat2LabelAr) { this.heroStat2LabelAr = heroStat2LabelAr; }
    public String getHeroStat2LabelFr() { return heroStat2LabelFr; }
    public void setHeroStat2LabelFr(String heroStat2LabelFr) { this.heroStat2LabelFr = heroStat2LabelFr; }
    public String getHeroStat2LabelEn() { return heroStat2LabelEn; }
    public void setHeroStat2LabelEn(String heroStat2LabelEn) { this.heroStat2LabelEn = heroStat2LabelEn; }

    public String getHeroStat3ValueAr() { return heroStat3ValueAr; }
    public void setHeroStat3ValueAr(String heroStat3ValueAr) { this.heroStat3ValueAr = heroStat3ValueAr; }
    public String getHeroStat3ValueFr() { return heroStat3ValueFr; }
    public void setHeroStat3ValueFr(String heroStat3ValueFr) { this.heroStat3ValueFr = heroStat3ValueFr; }
    public String getHeroStat3ValueEn() { return heroStat3ValueEn; }
    public void setHeroStat3ValueEn(String heroStat3ValueEn) { this.heroStat3ValueEn = heroStat3ValueEn; }

    public String getHeroStat3LabelAr() { return heroStat3LabelAr; }
    public void setHeroStat3LabelAr(String heroStat3LabelAr) { this.heroStat3LabelAr = heroStat3LabelAr; }
    public String getHeroStat3LabelFr() { return heroStat3LabelFr; }
    public void setHeroStat3LabelFr(String heroStat3LabelFr) { this.heroStat3LabelFr = heroStat3LabelFr; }
    public String getHeroStat3LabelEn() { return heroStat3LabelEn; }
    public void setHeroStat3LabelEn(String heroStat3LabelEn) { this.heroStat3LabelEn = heroStat3LabelEn; }

    public String getCraftTitleAr() { return craftTitleAr; }
    public void setCraftTitleAr(String craftTitleAr) { this.craftTitleAr = craftTitleAr; }
    public String getCraftTitleFr() { return craftTitleFr; }
    public void setCraftTitleFr(String craftTitleFr) { this.craftTitleFr = craftTitleFr; }
    public String getCraftTitleEn() { return craftTitleEn; }
    public void setCraftTitleEn(String craftTitleEn) { this.craftTitleEn = craftTitleEn; }

    public String getCraftBodyAr() { return craftBodyAr; }
    public void setCraftBodyAr(String craftBodyAr) { this.craftBodyAr = craftBodyAr; }
    public String getCraftBodyFr() { return craftBodyFr; }
    public void setCraftBodyFr(String craftBodyFr) { this.craftBodyFr = craftBodyFr; }
    public String getCraftBodyEn() { return craftBodyEn; }
    public void setCraftBodyEn(String craftBodyEn) { this.craftBodyEn = craftBodyEn; }

    public String getClosingTitleAr() { return closingTitleAr; }
    public void setClosingTitleAr(String closingTitleAr) { this.closingTitleAr = closingTitleAr; }
    public String getClosingTitleFr() { return closingTitleFr; }
    public void setClosingTitleFr(String closingTitleFr) { this.closingTitleFr = closingTitleFr; }
    public String getClosingTitleEn() { return closingTitleEn; }
    public void setClosingTitleEn(String closingTitleEn) { this.closingTitleEn = closingTitleEn; }

    public String getClosingBodyAr() { return closingBodyAr; }
    public void setClosingBodyAr(String closingBodyAr) { this.closingBodyAr = closingBodyAr; }
    public String getClosingBodyFr() { return closingBodyFr; }
    public void setClosingBodyFr(String closingBodyFr) { this.closingBodyFr = closingBodyFr; }
    public String getClosingBodyEn() { return closingBodyEn; }
    public void setClosingBodyEn(String closingBodyEn) { this.closingBodyEn = closingBodyEn; }
}
