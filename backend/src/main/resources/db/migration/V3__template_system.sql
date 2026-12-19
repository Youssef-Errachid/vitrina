-- Template system: real landing-page templates (not colour variants), customer reviews and related products.
-- Product data stays in its own tables, so switching a product's template never touches it.

-- 1. Templates get a description for the admin gallery.
ALTER TABLE template ADD COLUMN description VARCHAR(500);

INSERT INTO template (code, name, description, preview_url) VALUES
    ('marketplace', 'Marketplace',
     'Complete e-commerce page: image gallery with thumbnails, price and buy buttons, trust badges, features, customer reviews, FAQ and related products.',
     NULL),
    ('editorial', 'Editorial',
     'Brand-story layout: full-screen hero, large serif headings, alternating image and text sections, testimonials as quotes and a sticky buy bar on phones.',
     NULL);

-- 2. The old colour variants are replaced; their products move to the closest new template.
UPDATE product SET template_id = (SELECT id FROM template WHERE code = 'marketplace')
WHERE template_id IN (SELECT id FROM template WHERE code IN ('classic', 'bold'));

UPDATE product SET template_id = (SELECT id FROM template WHERE code = 'editorial')
WHERE template_id IN (SELECT id FROM template WHERE code = 'minimal');

DELETE FROM template WHERE code IN ('classic', 'bold', 'minimal');

-- 3. Customer reviews entered by the admin (product data, shown by templates that support them).
CREATE TABLE product_review (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT NOT NULL,
    position INT NOT NULL DEFAULT 0,
    author VARCHAR(100) NOT NULL,
    city VARCHAR(100),
    rating INT NOT NULL,
    body VARCHAR(1000) NOT NULL,
    FOREIGN KEY (product_id) REFERENCES product(id) ON DELETE CASCADE
);

-- 4. Related products chosen by the admin, in display order.
CREATE TABLE product_related (
    product_id BIGINT NOT NULL,
    related_id BIGINT NOT NULL,
    position INT NOT NULL DEFAULT 0,
    PRIMARY KEY (product_id, related_id),
    FOREIGN KEY (product_id) REFERENCES product(id) ON DELETE CASCADE,
    FOREIGN KEY (related_id) REFERENCES product(id) ON DELETE CASCADE
);
