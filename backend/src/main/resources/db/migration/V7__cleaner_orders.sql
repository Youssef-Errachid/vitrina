-- Cleaner orders: optional address, customer language, internal notes and duplicate flag.
ALTER TABLE customer_order MODIFY COLUMN address VARCHAR(500) NULL;
ALTER TABLE customer_order ADD COLUMN lang VARCHAR(2);
ALTER TABLE customer_order ADD COLUMN note VARCHAR(1000);
ALTER TABLE customer_order ADD COLUMN duplicate_of_order_id BIGINT;

-- Existing local phones 0[5-7] + 8 digits become +212XXXXXXXXX; other values are left unchanged.
UPDATE customer_order
SET phone = CONCAT('+212', SUBSTRING(phone, 2))
WHERE phone REGEXP '^0[5-7][0-9]{8}$';

CREATE INDEX idx_customer_order_phone_created ON customer_order (phone, created_at);
CREATE INDEX idx_customer_order_status_created_id ON customer_order (status, created_at, id);
CREATE INDEX idx_customer_order_created_id ON customer_order (created_at, id);
CREATE INDEX idx_order_item_product_order ON order_item (product_id, order_id);
