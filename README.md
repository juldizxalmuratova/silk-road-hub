# Silk Road Hub

A full-stack travel marketplace for the Silk Road. Travellers book tours, stay with local hosts, buy tickets for cooking classes and festivals, and order crafts from the people who make them. Agencies, hosts and craft shops manage their own listings, and an admin approves partners and keeps the platform clean. All payments are **simulated**: no real money is taken.

- **Live site:** https://silk-road-hub.onrender.com
- **Health check:** https://silk-road-hub.onrender.com/api/health
- **Module:** UDE5007CM Web Development

> The free Render plan sleeps after 15 minutes without visitors. The first visit can take about 30–50 seconds to wake it up.

## Features

| Area | What it does |
|---|---|
| Tours | Search and filter by country, season, climate, family policy, price and length. Book, pay, cancel and review after the trip. |
| Stays | Any traveller can also become a host. Guests send stay requests; the host accepts or declines; paid or free stays. |
| Events | Food, craft, culture, festival and adventure events with a fixed number of seats. Sales stop when the event is full. |
| Market | Craft products with a cart, stock control, hotel delivery or pickup, and a seller panel to prepare orders. |
| Payments | Simulated card checkout with Luhn validation, a decline test card and only the last 4 digits stored. |
| Panels | Traveller dashboard, host panel, agency panel (tours, events, bookings), shop panel and admin panel. |
| Admin | Approve or reject agencies and shops, manage users, hide or show content, remove reviews, see revenue and payments. |

## Demo accounts

All demo accounts use the password **`SilkRoad#2026`**. The login page also has one-click demo buttons.

| Role | Email |
|---|---|
| Traveller | `traveller@silkroadhub.test` |
| Host (a traveller with stays) | `azizbek.karimov@host.silkroadhub.test` |
| Agency | `toureast.travel@agency.silkroadhub.test` |
| Seller (craft shop) | `bukhara.suzani.house@shop.silkroadhub.test` |
| Admin | `admin@silkroadhub.test` |

The seed data also contains one **pending agency** (Khiva Heritage Tours) and one **pending shop** (Margilan Silk Corner), so the admin approval flow can be shown.

## Test cards (simulated payments)

| Card number | Result |
|---|---|
| `4242 4242 4242 4242` (Visa) | Payment succeeds |
| `9860 1234 5678 9015` (Humo) | Payment succeeds |
| `8600 4912 3456 7897` (UzCard) | Payment succeeds |
| `4000 0000 0000 0002` | Declined by the "bank" (HTTP 402) |
| Any number that fails the Luhn check | Rejected as invalid (HTTP 400) |
| Repeated or sequential digits (`4444…`, `1234 5678…`) or an unknown card type | Rejected (HTTP 400) |

Use any future expiry date (e.g. `12/30`), any 3-digit CVC and any name.

## Tech stack

- **Frontend:** HTML, Bootstrap 5.3 (CDN with SRI hashes), vanilla JavaScript (`fetch`)
- **Backend:** Node.js, Express 5
- **Database:** PostgreSQL on Neon (15 tables, constraints, transactions, row locks)
- **Auth:** bcrypt (12 rounds), JWT in an httpOnly, SameSite=Strict cookie
- **Security:** helmet (Content-Security-Policy), CORS whitelist, express-validator, rate-limited login, parameterised SQL
- **Testing:** Jest + Supertest (43 API tests)
- **Hosting:** Render (web service) + Neon (database), GitHub for version control

## Installation guide

### 1. Prerequisites
- Node.js 20 or newer
- A PostgreSQL database (a free [Neon](https://neon.tech) project works; a local PostgreSQL also works)
- `psql` to load the schema (or paste the SQL into the Neon SQL editor)

### 2. Clone and install
```bash
git clone https://github.com/juldizxalmuratova/silk-road-hub.git
cd silk-road-hub
npm install
```

### 3. Environment variables
Copy the example file and fill in real values:
```bash
cp .env.example .env
```

| Variable | Meaning |
|---|---|
| `NODE_ENV` | `development` locally, `production` on Render (turns on the Secure cookie flag) |
| `PORT` | Port for the server (Render sets this itself) |
| `DATABASE_URL` | PostgreSQL connection string. For Neon, end it with `?sslmode=verify-full` |
| `JWT_SECRET` | Long random string: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Login lifetime, e.g. `1d` |
| `CLIENT_ORIGIN` | Allowed origin for CORS, e.g. `http://localhost:3000` |
| `TEST_DATABASE_URL` | Only for tests: a **separate** database (e.g. a Neon `test` branch) |

`.env` is in `.gitignore`. Never commit it.

### 4. Create the tables and demo data
```bash
npm run db:schema
npm run db:seed
```
On Neon you can instead open the SQL Editor and run `db/schema.sql`, then `db/seed.sql`. Files in `db/migrations/` are small fixes applied after the first deploy.

### 5. Run
```bash
npm run dev     # development, restarts on file changes (nodemon)
npm start       # production
```
Open http://localhost:3000.

### 6. Run the tests
```bash
npx jest --verbose
```
The tests create users, bookings and payments, so they run against `TEST_DATABASE_URL`. If that variable is missing, or points at the same database as `DATABASE_URL`, `tests/setup.js` stops before any test runs.

![43 API tests passing](docs/screenshots/30-tests-passed.jpg)

## Deployment (Render + Neon)

1. Create a Neon project in the Frankfurt region and run the schema and seed.
2. On Render, create a **Web Service** from the GitHub repository. Build command: `npm ci`. Start command: `npm run start`. Health check path: `/api/health`.
3. Add the environment variables `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` and `CLIENT_ORIGIN=https://silk-road-hub.onrender.com`.
4. Every push to `main` deploys automatically.

## User guide

- **Traveller:** sign up, browse Tours, Stays, Events or Market, then book and pay at checkout. Everything you booked or bought is in **My trips** (dashboard), with tabs for tours, stays, events, market orders and payments. After a trip you can leave a review.
- **Host:** any traveller can open **Host panel**, add a stay (free or up to $50 a night), then accept or decline guests' requests.
- **Agency:** register as an agency and wait for admin approval. Then create tours and events in the **Agency panel**, see bookings and mark finished trips as completed.
- **Seller:** register a craft shop and wait for approval. Then add products and stock in the **Shop panel** and move paid orders to "Ready" and "Completed".
- **Admin:** the **Admin panel** shows platform numbers and revenue, the approval queue, users, content visibility, reviews and the latest payments.

## API overview

All endpoints return JSON. Errors look like `{ "error": "message", "details": [...] }`.

| Method & path | Who | Purpose |
|---|---|---|
| `POST /api/auth/register`, `/login`, `/logout` · `GET /api/auth/me` | Public | Accounts and session cookie |
| `GET /api/tours`, `/api/tours/:id`, `/api/tours/:id/reviews` | Public | Search tours (filters, sorting, pages) |
| `POST/PUT/DELETE /api/tours` · `GET /api/tours/mine` | Approved agency | Manage own tours |
| `GET /api/stays`, `/api/stays/:id` · `POST /api/stays/:id/requests` | Public / traveller | Search stays, send a stay request |
| `POST/PUT/DELETE /api/stays` · `GET /api/stays/requests/incoming` · `PATCH /api/stays/requests/:id` | Host | Manage stays and requests |
| `POST /api/bookings` · `GET /api/bookings/mine` · `PATCH /api/bookings/:id/cancel` | Traveller | Tour bookings |
| `GET /api/bookings/agency` · `PATCH /api/bookings/:id/complete` | Agency | Bookings for own tours |
| `GET /api/events`, `/api/events/:id` · `POST /api/events/:id/bookings` | Public / traveller | Events and tickets |
| `POST/PUT/DELETE /api/events` · `GET /api/events/bookings/agency` | Approved agency | Manage own events |
| `GET /api/products` · `POST /api/orders` · `GET /api/orders/mine` | Public / traveller | Market and orders |
| `POST/PUT/DELETE /api/products` · `GET /api/orders/shop` · `PATCH /api/orders/:id/status` | Approved seller | Shop management |
| `POST /api/payments` · `GET /api/payments/mine` | Owner of the item | Simulated card payment |
| `POST/PUT/DELETE /api/reviews` | Traveller (after the trip) | Reviews |
| `GET /api/destinations` | Public | Tours and stays per country (for the map) |
| `/api/admin/*` | Admin | Stats, partner approvals, users, content, reviews, payments |
| `GET /api/health` | Public | App and database status |

Status codes used: 200, 201, 204, 400 (validation), 401 (not logged in), 402 (card declined), 403 (wrong role or not the owner), 404, 409 (conflict: duplicate, sold out, out of stock, wrong state), 413 (body too large), 429 (too many login attempts), 500.

## Project structure

```
src/
  app.js            Express app: security middleware, routes, error handler
  server.js         Starts the server
  db/pool.js        PostgreSQL connection pool
  routes/           URL + validation rules per feature
  controllers/      Request handlers (parameterised SQL only)
  middleware/       auth (JWT), roles, validation, rate limit, error handler
  utils/luhn.js     Card number check
db/
  schema.sql        15 tables with constraints and indexes
  seed.sql          Demo data
  migrations/       Small fixes after the first deploy
public/             HTML pages, css/theme.css, js/, img/, media/
tests/              Jest + Supertest API tests
```
