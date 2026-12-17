# Database schema

```mermaid
erDiagram
    category ||--o{ category_translation : has
    category ||--o{ product : contains
    template ||--o{ product : styles
    product ||--o{ product_translation : has
    product ||--o{ media : has
    product ||--o{ product_feature : has
    product_feature ||--o{ product_feature_translation : has
    product ||--o{ product_faq : has
    product_faq ||--o{ product_faq_translation : has
    customer_order ||--|{ order_item : contains
    product ||--o{ order_item : "ordered in"
    product ||--o{ page_visit : receives

    admin { bigint id PK
            string email UK
            string password_hash }
    category { bigint id PK
               string slug UK }
    category_translation { bigint category_id PK, FK
                           string lang PK
                           string name }
    template { bigint id PK
               string code UK
               string name
               string preview_url }
    product { bigint id PK
              bigint category_id FK
              bigint template_id FK
              string slug UK
              decimal price
              decimal old_price
              string status
              json theme_config }
    product_translation { bigint product_id PK, FK
                          string lang PK
                          string name
                          text description }
    media { bigint id PK
            bigint product_id FK
            string type
            string url
            int position }
    product_feature { bigint id PK
                      bigint product_id FK
                      int position }
    product_feature_translation { bigint feature_id PK, FK
                                  string lang PK
                                  string text }
    product_faq { bigint id PK
                  bigint product_id FK
                  int position }
    product_faq_translation { bigint faq_id PK, FK
                              string lang PK
                              string question
                              text answer }
    customer_order { bigint id PK
                     string customer_name
                     string phone
                     string city
                     string address
                     string status
                     datetime created_at }
    order_item { bigint id PK
                 bigint order_id FK
                 bigint product_id FK
                 int quantity
                 decimal unit_price }
    page_visit { bigint product_id PK, FK
                 date date PK
                 int count }
```

## Rules
- Money is `DECIMAL(10,2)` in MAD (`BigDecimal` in Java).
- `order_item.unit_price` is copied at order time, so later price changes don't alter old orders.
- A product that has orders can't be hard-deleted; set it back to draft.