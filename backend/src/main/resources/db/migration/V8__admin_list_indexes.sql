-- Indexes used by real queries introduced with the server-side admin lists:
-- visits grouped/filtered by day for statistics, and the home page product list.
CREATE INDEX idx_page_visit_date_product ON page_visit (visit_date, product_id);
CREATE INDEX idx_product_status_show_on_home_id ON product (status, show_on_home, id);
