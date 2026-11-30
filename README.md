# Site-Tracker

A full-stack app for tracking telecom sites, the equipment installed on them, their inspections and lease contracts. Users sign up, log in with a JWT and keep a personal **watchlist** of sites they are responsible for.

Builds on homework 3 (the REST API). This version adds users and JWT authentication, two new relationship types (one-to-one and many-to-many) and a React frontend. Each part runs as its own Docker Compose service.

## Tech stack

| Service | Stack |
|---|---|
| `frontend` | React 19, React Router 7, Vite 7; built and served by nginx, which also proxies `/api` to the backend |
| `backend` | Node.js 20, Express 5, TypeORM (migrations), zod validation, `jsonwebtoken`, `bcryptjs` |
| `db` | PostgreSQL 16 |

## Run

Requires Docker with Compose.

```bash
docker compose up --build
```

| URL | What |
|---|---|
| http://localhost:8080 | frontend |
| http://localhost:3000/api | backend REST API (also reachable through the frontend at `:8080/api`) |
| http://localhost:3000/health | backend + database health |

Every setting has a default, so no `.env` file is needed. To override values, create `.env` next to `docker-compose.yml`:

| Variable | Default | Purpose |
|---|---|---|
| `JWT_SECRET` | `change-me-in-env-file` | HMAC key for signing tokens. **Set your own.** |
| `JWT_EXPIRES_IN` | `1d` | token lifetime |
| `PORT` / `FRONTEND_PORT` | `3000` / `8080` | host ports |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | `postgres` / `postgres` / `site_tracker` | database |
| `SEED_ON_START` | `true` | insert sample data when the database is empty |

On start the backend runs the migrations. If the database is empty, it also seeds it.

**Seeded accounts:** `demo`, `aigerim`, `daniyar`, `timur`, `madina`, `yerlan`, `nurlan`, `saule`, `asel`, `bolat`. All use the password **`password123`**. You can log in with the username or the email.

Reset everything: `docker compose down -v && docker compose up --build`.

### Without Docker

```bash
cd backend && npm install && npm run dev        # needs PostgreSQL; DB_* env vars as above
cd frontend && npm install && npm run dev       # http://localhost:5173, proxies /api to 127.0.0.1:3000
```

## Data model

```mermaid
erDiagram
    CITY ||--o{ SITE : has
    SITE ||--o{ EQUIPMENT : contains
    SITE ||--o{ INSPECTION : "is checked by"
    SITE ||--o| SITE_LEASE : "is leased under"
    USER }o--o{ SITE : watches

    USER { int id PK
           varchar username UK "case-insensitive"
           varchar email UK
           varchar password_hash
           varchar full_name
           int token_version }
    SITE_LEASE { int id PK
                 int site_id FK,UK
                 varchar landlord
                 int monthly_rent
                 date start_date
                 date end_date }
    SITE_WATCHERS { int user_id PK,FK
                    int site_id PK,FK }
```

| Relationship | Tables | Meaning |
|---|---|---|
| **one-to-one** | `sites` ↔ `site_leases` (`site_id` is `UNIQUE`) | a site stands on land or a roof rented under at most one contract |
| **one-to-many** | `cities` → `sites`, `sites` → `equipment`, `sites` → `inspections` | |
| **many-to-many** | `users` ↔ `sites` via `site_watchers` | each user watches many sites; each site is watched by many users |

Seed sizes: 10 cities, 14 sites, 20 equipment, 15 inspections, 11 leases, 10 users, 18 watchlist links.

## Authentication

- `POST /api/auth/signup` and `POST /api/auth/login` return `{ token, user }`. Passwords are hashed with bcrypt.
- Send the token as `Authorization: Bearer <token>`.
- **All `GET` endpoints are public.** Every `POST`, `PUT`, `PATCH` and `DELETE` returns `401` without a valid token. One `GET` is also protected: `/api/me/watchlist`, because it belongs to the current user.
- Changing the password increments `users.token_version`. Tokens issued before the change stop working, so other devices are logged out. The response carries a fresh token for the current session.

Full endpoint list: [docs/API.md](docs/API.md).

## Postman collection

[postman/site-tracker.postman_collection.json](postman/site-tracker.postman_collection.json) has 77 requests and 135 assertions. Run it top to bottom; it can be run again and again. It:

1. signs up a new user, logs in, and stores the JWT in the `token` variable (sent as a Bearer token by every request);
2. tests the profile endpoints: `GET /auth/me`, username change, password change, and that the old token is revoked;
3. checks that GET works without a token and every write without a token returns 401;
4. does create/read/PUT/PATCH for cities, sites, leases, equipment and inspections, including the 400/404/409 error cases;
5. tests the watchlist (many-to-many), then deletes everything it created.

Import it in Postman and use the Runner, or run it from the command line with the stack up:

```bash
cd backend && npm install && npm run test:api
```

`baseUrl` defaults to `http://localhost:3000`. On macOS, if something else is listening on that port, override it with `npx newman run ../postman/site-tracker.postman_collection.json --env-var baseUrl=http://127.0.0.1:3000`.

## Frontend

| Route | Access | What it does |
|---|---|---|
| `/` | public | dashboard tiles plus the site list; logged-in users get **Watch** toggles and **New site** |
| `/sites/:id` | public | site details: health, lease, equipment, inspections. Logged-in users can edit everything here (CRUD for the lease, equipment, inspections and the site) |
| `/login`, `/signup` | public | auth forms with per-field server validation messages |
| `/profile` | **protected** | current user info, change username / full name, change password |
| `/watchlist` | **protected** | the user's watched sites, problem sites first (faulty equipment or a bad last inspection); unwatch |
| `/sites/new`, `/sites/:id/edit` | **protected** | create / edit a site |

How the frontend handles state and errors:

- **JWT:** the token is kept in `localStorage` and checked against `GET /api/auth/me` on page load. A 401 from any request logs the user out and shows "session expired". Logging out in one tab logs out the others. Protected routes redirect to `/login` and return to the requested page after login.
- **Loading states:** every request shows a spinner or a disabled "Saving…" button.
- **API errors:** network failures, `4xx`/`5xx` messages and per-field validation details from the backend's `{ error: { code, message, details } }` responses are shown next to the matching inputs. Pages that fail to load get a **Retry** button.

## Project layout

```
backend/src/
  entities/      City, Site, Equipment, Inspection, SiteLease, User (TypeORM EntitySchema)
  migrations/    InitSchema (hw3), AuthLeasesWatchlist (users, site_leases, site_watchers)
  middleware/    auth.js (requireAuth, requireAuthForWrites), validate.js, errors.js
  routes/        auth, me (watchlist), cities, sites, equipment, inspections, leases, stats
  schemas/       zod request schemas
frontend/src/
  api/           fetch client (JWT + error normalisation), useFetch, useWatchedIds
  auth/          AuthContext, ProtectedRoute
  pages/         Sites, SiteDetail, SiteForm, Watchlist, Profile, Login, Signup
frontend/nginx.conf.template   serves the SPA and proxies /api to the backend
```
