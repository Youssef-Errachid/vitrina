-- Store settings: a single editable record (id = 1) whose values admins can change
-- without a new build. Visitors only ever see the public subset. No secrets.
CREATE TABLE store_settings (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,

    -- Contact & ads
    whatsapp_number VARCHAR(50),
    meta_pixel_id VARCHAR(100),

    -- Legal information (ar / fr / en)
    legal_name_ar VARCHAR(500),
    legal_name_fr VARCHAR(500),
    legal_name_en VARCHAR(500),
    legal_address_ar TEXT,
    legal_address_fr TEXT,
    legal_address_en TEXT,
    contact_email VARCHAR(255),
    retention_period_ar VARCHAR(500),
    retention_period_fr VARCHAR(500),
    retention_period_en VARCHAR(500),
    cndp_number VARCHAR(50),

    -- Landing page texts (ar / fr / en)
    hero_eyebrow_ar VARCHAR(300),
    hero_eyebrow_fr VARCHAR(300),
    hero_eyebrow_en VARCHAR(300),
    hero_title_ar VARCHAR(300),
    hero_title_fr VARCHAR(300),
    hero_title_en VARCHAR(300),
    hero_description_ar TEXT,
    hero_description_fr TEXT,
    hero_description_en TEXT,

    hero_stat1_value_ar VARCHAR(100),
    hero_stat1_value_fr VARCHAR(100),
    hero_stat1_value_en VARCHAR(100),
    hero_stat1_label_ar VARCHAR(300),
    hero_stat1_label_fr VARCHAR(300),
    hero_stat1_label_en VARCHAR(300),
    hero_stat2_value_ar VARCHAR(100),
    hero_stat2_value_fr VARCHAR(100),
    hero_stat2_value_en VARCHAR(100),
    hero_stat2_label_ar VARCHAR(300),
    hero_stat2_label_fr VARCHAR(300),
    hero_stat2_label_en VARCHAR(300),
    hero_stat3_value_ar VARCHAR(100),
    hero_stat3_value_fr VARCHAR(100),
    hero_stat3_value_en VARCHAR(100),
    hero_stat3_label_ar VARCHAR(300),
    hero_stat3_label_fr VARCHAR(300),
    hero_stat3_label_en VARCHAR(300),

    craft_title_ar VARCHAR(300),
    craft_title_fr VARCHAR(300),
    craft_title_en VARCHAR(300),
    craft_body_ar TEXT,
    craft_body_fr TEXT,
    craft_body_en TEXT,

    closing_title_ar VARCHAR(300),
    closing_title_fr VARCHAR(300),
    closing_title_en VARCHAR(300),
    closing_body_ar TEXT,
    closing_body_fr TEXT,
    closing_body_en TEXT,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Singleton settings row. Every value is optional.
INSERT INTO store_settings (id) VALUES (1);
