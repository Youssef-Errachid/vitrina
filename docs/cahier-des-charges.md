# Vitrina — Cahier des Charges

**Author:** Youssef Errachid · **Date:** December 16, 2026

## 1. Project overview

Vitrina is a web application for a single store. Each product has its own interactive landing page with a unique link. Customers arrive through a product link (for example a Facebook ad), then order directly. There is no store listing or search: the home page only presents products the admin explicitly selects, and related products are only the ones the admin manually chooses.

## 2. Objectives

- Publish a new product with a professional page without writing code.
- Let customers order without creating an account.
- Collect and track all orders in one dashboard.

## 3. Users

| User | Permissions |
| --- | --- |
| Customer (visitor) | Browse the home page and product pages, send an order |
| Admin (one person) | Manage products, templates, orders and settings |

## 4. Functional requirements

### 4.1 Customer interface

- A landing page per product (e.g. `/p/product-name`) with images, video, description, price in MAD, old price, features and FAQ.
- A home page (`/`) listing only published products whose `show_on_home` option is enabled, newest first. A marquee shows only the categories of the displayed products.
- Related products on a product page: only the published products manually chosen by the admin, in the chosen order; no automatic same-category fallback.
- Language selection: Arabic, French, English.
- No store listing, search or "Explore all products" button. Every product still opens by its slug even when it is not shown on the home page.

### 4.2 Ordering

- Order form: name, WhatsApp number, city, address (optional), quantity.
- Cash on delivery.
- After submission, a confirmation message with a button that opens WhatsApp with a prefilled message.
- The admin contacts the customer on WhatsApp to confirm the order and arrange delivery.

### 4.3 Admin dashboard

- Secure login.
- Create, edit and delete products and categories.
- Upload and reorder images and videos.
- Enter content in the three languages.
- Choose a template and preview it before publishing.
- Product status: draft or published.
- Choose whether a product appears on the home page (`show_on_home`) and manually choose its related products.
- Order list with a WhatsApp contact button, search, pagination, CSV export, order editing and statuses: new, no answer, confirmed, shipped, delivered, cancelled, returned.
- Statistics: visits, orders and conversion rate per product.

## 5. Templates

- The target is ten templates, each a React component reading the same product data.
- Every template is mobile responsive and supports both RTL and LTR.
- The admin can change the primary color and show or hide sections.
- Changing the template does not change the product data.

## 6. Non-functional requirements

- **Performance:** published products are cached in Redis and evicted on update; images are compressed.
- **Security:** Spring Security with JWT, BCrypt password hashing, input validation, rate limiting on orders, HTTPS.
- **Sharing:** the server generates Open Graph tags for each product so its image and title appear on WhatsApp and Facebook.
- **Mobile first:** the design targets phones before desktops.

## 7. Technical architecture

| Area | Technology |
| --- | --- |
| Backend | Java, Spring Boot, Spring Security, JPA/Hibernate, DTOs, MapStruct, Maven |
| Frontend | React |
| Database | MySQL (H2 for tests) |
| Cache | Redis |
| Media | Cloudinary or MinIO (only URLs are stored in the database) |
| Testing | JUnit |
| Deployment | Docker |

## 8. Initial data model

| Table | Main fields |
| --- | --- |
| admin | id, email, password_hash |
| category | id, slug |
| category_translation | category_id, lang, name |
| product | id, category_id, template_id, slug, price, old_price, status, show_on_home, theme_config |
| product_translation | product_id, lang, name, description |
| media | id, product_id, type, url, position |
| template | id, code, name, preview_url |
| customer_order | id, customer_name, phone, city, address, lang, status, note, duplicate_of_order_id, created_at |
| order_item | order_id, product_id, quantity, unit_price |
| page_visit | product_id, visit_date, visit_count |
Product features and FAQ entries will be added to the data model during the design phase.

## 9. Milestones

| Phase | Content |
| --- | --- |
| 1 | Design: UML diagrams, database schema, wireframes |
| 2 | Backend: authentication, products, media, tests |
| 3 | First version: dashboard, home page, three templates, orders |
| 4 | Three languages, Redis, sharing tags |
| 5 | Remaining templates and statistics |
| 6 | Final testing and deployment |

## 10. Out of scope for now

- Online payment.
- Customer accounts.
- Multiple vendors or employees.
- Integration with delivery companies.
- Automated messaging through the WhatsApp Business API.

## 11. Acceptance criteria

- The admin can publish a complete product with images, video and a template from the dashboard.
- A product link opens correctly on a phone in all three languages.
- Every order appears in the dashboard and its customer can be contacted on WhatsApp.
- The dashboard cannot be accessed without logging in.
