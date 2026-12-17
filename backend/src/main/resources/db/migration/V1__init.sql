CREATE TABLE admin (
                       id BIGINT AUTO_INCREMENT PRIMARY KEY,
                       email VARCHAR(190) NOT NULL UNIQUE,
                       password_hash VARCHAR(100) NOT NULL
);

CREATE TABLE category (
                          id BIGINT AUTO_INCREMENT PRIMARY KEY,
                          slug VARCHAR(150) NOT NULL UNIQUE
);

CREATE TABLE category_translation (
                                      category_id BIGINT NOT NULL,
                                      lang VARCHAR(2) NOT NULL,
                                      name VARCHAR(150) NOT NULL,
                                      PRIMARY KEY (category_id, lang),
                                      FOREIGN KEY (category_id) REFERENCES category(id) ON DELETE CASCADE
);

CREATE TABLE template (
                          id BIGINT AUTO_INCREMENT PRIMARY KEY,
                          code VARCHAR(50) NOT NULL UNIQUE,
                          name VARCHAR(100) NOT NULL,
                          preview_url VARCHAR(500)
);

CREATE TABLE product (
                         id BIGINT AUTO_INCREMENT PRIMARY KEY,
                         category_id BIGINT NOT NULL,
                         template_id BIGINT NOT NULL,
                         slug VARCHAR(150) NOT NULL UNIQUE,
                         price DECIMAL(10,2) NOT NULL,
                         old_price DECIMAL(10,2),
                         status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
                         theme_config JSON,
                         FOREIGN KEY (category_id) REFERENCES category(id),
                         FOREIGN KEY (template_id) REFERENCES template(id)
);

CREATE TABLE product_translation (
                                     product_id BIGINT NOT NULL,
                                     lang VARCHAR(2) NOT NULL,
                                     name VARCHAR(200) NOT NULL,
                                     description TEXT,
                                     PRIMARY KEY (product_id, lang),
                                     FOREIGN KEY (product_id) REFERENCES product(id) ON DELETE CASCADE
);

CREATE TABLE media (
                       id BIGINT AUTO_INCREMENT PRIMARY KEY,
                       product_id BIGINT NOT NULL,
                       type VARCHAR(10) NOT NULL,
                       url VARCHAR(500) NOT NULL,
                       position INT NOT NULL DEFAULT 0,
                       FOREIGN KEY (product_id) REFERENCES product(id) ON DELETE CASCADE
);

CREATE TABLE product_feature (
                                 id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                 product_id BIGINT NOT NULL,
                                 position INT NOT NULL DEFAULT 0,
                                 FOREIGN KEY (product_id) REFERENCES product(id) ON DELETE CASCADE
);

CREATE TABLE product_feature_translation (
                                             feature_id BIGINT NOT NULL,
                                             lang VARCHAR(2) NOT NULL,
                                             text VARCHAR(500) NOT NULL,
                                             PRIMARY KEY (feature_id, lang),
                                             FOREIGN KEY (feature_id) REFERENCES product_feature(id) ON DELETE CASCADE
);

CREATE TABLE product_faq (
                             id BIGINT AUTO_INCREMENT PRIMARY KEY,
                             product_id BIGINT NOT NULL,
                             position INT NOT NULL DEFAULT 0,
                             FOREIGN KEY (product_id) REFERENCES product(id) ON DELETE CASCADE
);

CREATE TABLE product_faq_translation (
                                         faq_id BIGINT NOT NULL,
                                         lang VARCHAR(2) NOT NULL,
                                         question VARCHAR(500) NOT NULL,
                                         answer TEXT NOT NULL,
                                         PRIMARY KEY (faq_id, lang),
                                         FOREIGN KEY (faq_id) REFERENCES product_faq(id) ON DELETE CASCADE
);

CREATE TABLE customer_order (
                                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                customer_name VARCHAR(150) NOT NULL,
                                phone VARCHAR(30) NOT NULL,
                                city VARCHAR(100) NOT NULL,
                                address VARCHAR(500) NOT NULL,
                                status VARCHAR(20) NOT NULL DEFAULT 'NEW',
                                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_item (
                            id BIGINT AUTO_INCREMENT PRIMARY KEY,
                            order_id BIGINT NOT NULL,
                            product_id BIGINT NOT NULL,
                            quantity INT NOT NULL,
                            unit_price DECIMAL(10,2) NOT NULL,
                            FOREIGN KEY (order_id) REFERENCES customer_order(id) ON DELETE CASCADE,
                            FOREIGN KEY (product_id) REFERENCES product(id)
);

CREATE TABLE page_visit (
                            product_id BIGINT NOT NULL,
                            visit_date DATE NOT NULL,
                            visit_count INT NOT NULL DEFAULT 0,
                            PRIMARY KEY (product_id, visit_date),
                            FOREIGN KEY (product_id) REFERENCES product(id) ON DELETE CASCADE
);