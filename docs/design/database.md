# Database schema

\`\`\`mermaid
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
    product ||--o{ product_review : has
    product ||--o{ product_related : shows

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
               string description
               string preview_url }
    product_review { bigint id PK
                     bigint product_id FK
                     int position
                     string author
                     string city
                     int rating
                     string body }
    product_related { bigint product_id PK, FK
                      bigint related_id PK, FK
                      int position }
    product { bigint id PK
              bigint category_id FK
              bigint template_id FK
              string slug UK
              decimal price
              decimal old_price
              string status
              boolean show_on_home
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
                     string lang
                     string status
                     string note
                     bigint duplicate_of_order_id
                     datetime created_at }
    order_item { bigint id PK
                 bigint order_id FK
                 bigint product_id FK
                 int quantity
                 decimal unit_price }
    page_visit { bigint product_id PK, FK
        date visit_date PK
        int visit_count }
\`\`\`

## Rules
- Money is `DECIMAL(10,2)` in MAD (`BigDecimal` in Java).
- `order_item.unit_price` is copied at order time, so later price changes don't alter old orders.
- A product that has orders can't be hard-deleted; set it back to draft.
- Templates (V3): each `template.code` matches a React template in `frontend/src/store/templates/`. Product data
  (texts, prices, media, features, FAQ, reviews, related products) never depends on the template, so switching
  template only changes `product.template_id`. `theme_config` holds template configuration only: colour, visible
  sections and per-template options (`options.<code>`).
- A product has at most 5 images (image 1 = main image); videos are not counted.
- `product.show_on_home` (V5) controls the home page: `GET /api/public/products` returns only published products with
  `show_on_home = true`, newest first. A published product with `show_on_home = false` is still available at `/p/{slug}`.
  There is no store listing or search.
- `product_related` stores the admin's manually chosen related products in display order. Only published related
  products are returned; drafts never appear. An empty choice returns no related products (no automatic same-category
  fallback).
- Orders (V7): `phone` is stored normalized as `+212XXXXXXXXX`; `address` is optional; `lang` is the customer's
  storefront language (`ar`, `fr` or `en`, nullable); `note` is an admin-only internal follow-up note; and
  `duplicate_of_order_id` points to a possible earlier duplicate order (same normalized phone and product within
  24 hours, excluding cancelled orders). These internal fields are never exposed in the public order response.
