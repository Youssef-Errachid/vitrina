-- V4__ Add Spotlight and Gallery templates
-- Product data stays in its own tables, so switching a product's template never touches it.

-- 1. Insert the new templates (description column was added by V3)
INSERT INTO template (code, name, description, preview_url) VALUES
    ('spotlight', 'Spotlight',
     'Product on stage, order form right under the hero, benefits as icons, reviews carousel and FAQ. Built for traffic from ads and social media.',
     NULL),
    ('gallery', 'Gallery',
     'Large images stacked on one side, product information and order button fixed on the other. Quiet typography, lots of white space.',
     NULL);
