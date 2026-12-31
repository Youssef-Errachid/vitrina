# Vitrina

Single-store web app: each product has its own ad landing page (`/p/{slug}`), and the home page
shows only the published products the admin marks `show_on_home` (there is no store listing or search).
Related products are only the ones manually chosen by the admin. Cash-on-delivery orders are confirmed
on WhatsApp, with an admin dashboard. Arabic (RTL), French and English.

| Part | Stack |
| --- | --- |
| Backend | Java 25, Spring Boot 4, Spring Security (JWT), JPA/Hibernate, Flyway, MapStruct |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, TanStack Query |
| Data | MySQL 8.4, Redis 8 (product cache, order rate limit), Cloudinary (images and videos) |

## Development

\`\`\`bash
cd backend
docker compose up -d                       # MySQL on 3307, Redis on 6380
./mvnw spring-boot:run                     # API on http://localhost:8080

cd ../frontend
npm install
npm run dev                                # http://localhost:5173 (store) and /admin
\`\`\`

`backend/.env` (never committed; loaded automatically from `backend/` or the repository root).
Write values without quotes (for example `JWT_SECRET=...`, not `JWT_SECRET="..."`):

\`\`\`
JWT_SECRET=<openssl rand -hex 32>
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=<a strong password>
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
META_PIXEL_ID=
META_CAPI_ACCESS_TOKEN=
META_GRAPH_API_VERSION=v23.0
META_TEST_EVENT_CODE=
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
APP_PUBLIC_URL=http://localhost:8080
\`\`\`

The store's WhatsApp number, Meta Pixel ID and page texts come from the store
settings (database, editable in /admin/settings) instead of `frontend/.env`.
Enter them once in the Settings page; visitors see them without a new build.

Meta tracking is consent-based and optional:
- Without explicit consent nothing is loaded or sent: no `fbevents.js`, no `_fbp`/`_fbc` cookies, no Pixel or CAPI events.
- The browser Pixel ID is the store setting (editable in /admin/settings); it is used on `/p/{slug}` only.
- `META_PIXEL_ID` and `META_CAPI_ACCESS_TOKEN` (backend, also in `.env.prod`) enable server-side
  Purchase events through the Conversions API. `META_GRAPH_API_VERSION` defaults to `v23.0`;
  `META_TEST_EVENT_CODE` is optional and only for Meta Events Manager test events. The backend
  Conversions API falls back to `META_PIXEL_ID` when the store setting is empty.
- Leave any value empty to disable that part. Never commit real tokens.

Telegram new-order notifications are optional: set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` to enable
them. Leave either value empty to disable notifications silently. Set `APP_PUBLIC_URL` to the public store URL
used in the admin order link (for example `https://your-domain`); in production it defaults to
`https://${DOMAIN}` via `compose.prod.yaml`. Notifications are sent asynchronously after the order is saved and
never include the customer's name, phone or address. A Telegram failure never affects the order.

Tests (H2, no Docker needed): `cd backend && ./mvnw test`

## Deployment (Docker)

One image: Spring Boot serves the React build, the API and the Open Graph tags.
Caddy in front provides HTTPS with an automatic Let's Encrypt certificate.

On a server with Docker, a domain pointing to it, and ports 80/443 open:

\`\`\`bash
git clone <repo> vitrina && cd vitrina
cp .env.prod.example .env.prod      # fill in DOMAIN, passwords, JWT_SECRET, ADMIN_*, CLOUDINARY_*
docker compose -f compose.prod.yaml --env-file .env.prod up -d --build
docker compose -f compose.prod.yaml logs -f app   # wait for "Started VitrinaApplication"
\`\`\`

Then open `https://<DOMAIN>/admin`. Updating after a `git pull`: run the same `up -d --build` command.

Backup the database:

\`\`\`bash
docker compose -f compose.prod.yaml --env-file .env.prod exec mysql \
  sh -c 'mysqldump -u root -p"$MYSQL_ROOT_PASSWORD" vitrina' > backup-$(date +%F).sql
\`\`\`

Notes:
- The app container has no public port; only Caddy reaches it. This keeps the client IP used by the order rate limit trustworthy.
- Everything runs in UTC (`TZ=UTC`, `-Duser.timezone=UTC`, `app.timezone=UTC`, JDBC/MySQL session UTC):
  order timestamps, statistics day boundaries, admin dates and CSV exports all show the same UTC time.
  Morocco permanently returned to GMT+0 on 2026-09-20; UTC avoids relying on a possibly outdated JDK/MySQL
  timezone database and has no DST. `./mvnw spring-boot:run` and `./mvnw test` use UTC automatically.
- Data lives in Docker volumes (`mysql_data`, `caddy_data`). Images and videos are in Cloudinary.

## Product templates

Each product landing page is rendered by a template (Template 01 `marketplace`, Template 02 `editorial`).
The admin picks one when creating a product and can switch at any time, even after publishing; no product data changes.

To add Template 03:
1. Create `frontend/src/store/templates/<code>/` with `manifest.js` (name, description, supported sections,
   default colour, options) and a component that receives `{ product, text, preview, show, options }`.
2. Register it in `frontend/src/store/templates/registry.js`.
3. Add a Flyway migration inserting `(code, name, description)` into `template`.

The admin gallery previews it automatically with sample content (`/admin/templates/<code>/demo`).

## Documentation

- `docs/cahier-des-charges.md`: requirements
- `docs/design/`: database schema, UML diagrams, wireframes

