# Site-Tracker API

Base URL: `http://localhost:3000/api` (or `http://localhost:8080/api` through the frontend).

## Conventions

- JSON in, JSON out. Unknown body fields are rejected.
- 🔒 = requires `Authorization: Bearer <token>`. **Every `POST`, `PUT`, `PATCH` and `DELETE` is 🔒**, and so is `GET /me/watchlist`. All other `GET`s are public.
- List endpoints accept optional `page` (default 1) and `limit` (default 20, max 100) and return `{ data: [...], meta: { page, limit, total, totalPages } }`. Some lists also take filters (shown below); none are required.
- Errors always look like:

```json
{ "error": { "status": 400, "code": "VALIDATION_ERROR", "message": "Request validation failed",
             "details": [ { "field": "username", "messages": ["must be at least 3 characters"] } ] } }
```

| Status | `code` | When |
|---|---|---|
| 400 | `BAD_REQUEST`, `VALIDATION_ERROR` | malformed JSON, invalid fields, bad path id, wrong current password |
| 401 | `UNAUTHORIZED` | missing / invalid / expired token, revoked session, wrong login |
| 404 | `NOT_FOUND` | resource or route does not exist |
| 409 | `CONFLICT` | duplicate username / email / city / serial number / lease, delete blocked by children |
| 500 | `INTERNAL_SERVER_ERROR` | unexpected |

## Auth

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/auth/signup` | `{ username, email, password, fullName? }` | `201 { token, user }` |
| POST | `/auth/login` | `{ username, password }` (`username` may be the email) | `200 { token, user }` |
| GET 🔒 | `/auth/me` | | `user` |
| PATCH 🔒 | `/auth/me` | `{ username?, fullName? }` | `user` |
| PUT 🔒 | `/auth/me/password` | `{ currentPassword, newPassword }` | `{ token, user }`; earlier tokens are revoked |

Rules: `username` is 3–30 characters (`A-Z a-z 0-9 _ .`) and unique ignoring case. `email` is a valid address, stored lowercase and unique. `password` is 8–72 characters. The token is an HS256 JWT `{ sub: userId, ver: tokenVersion }` and expires after `JWT_EXPIRES_IN`.

`user` = `{ id, username, email, fullName, createdAt, updatedAt, watchedSiteCount }`.

```bash
TOKEN=$(curl -s -X POST localhost:3000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"username":"demo","password":"password123"}' | jq -r .token)
curl localhost:3000/api/auth/me -H "Authorization: Bearer $TOKEN"
```

## Watchlist (many-to-many users ↔ sites)

| Method | Path | Body | Response |
|---|---|---|---|
| GET 🔒 | `/me/watchlist` | | `{ data: [site] }`, sorted by name |
| POST 🔒 | `/me/watchlist` | `{ siteId }` | `201 site` when added, `200 site` if it was already there |
| DELETE 🔒 | `/me/watchlist/:siteId` | | `204`, or `404` if the site is not on the watchlist |

## Sites

| Method | Path | Notes |
|---|---|---|
| GET | `/sites` | filters: `search`, `cityId`, `status`; `sort=id\|name\|createdAt`, `order` |
| GET | `/sites/:id` | includes `city`, `lease` (one-to-one, or `null`) |
| POST 🔒 | `/sites` | `{ name, address?, cityId?, status? }` |
| PUT 🔒 | `/sites/:id` | full replace, same body |
| PATCH 🔒 | `/sites/:id` | any subset |
| DELETE 🔒 | `/sites/:id` | `409` if it still has equipment or inspections; `?force=true` deletes them too (the lease and watchlist links always go with the site) |
| GET | `/sites/:id/equipment`, `/sites/:id/inspections` | children of the site |
| POST 🔒 | `/sites/:id/equipment`, `/sites/:id/inspections` | create a child |

Every site in a response also carries `equipmentCount`, `faultyEquipmentCount`, `inspectionCount`, `watcherCount` and `lastInspection`.
`status` ∈ `active, inactive, under_construction, decommissioned`.

## Site leases (one-to-one with sites)

| Method | Path | Body |
|---|---|---|
| GET | `/leases`, `/leases/:id` | |
| POST 🔒 | `/leases` | `{ siteId, landlord, monthlyRent, startDate, endDate? }`; `409` if the site already has a lease |
| PUT 🔒 | `/leases/:id` | `{ landlord, monthlyRent, startDate, endDate? }` |
| PATCH 🔒 | `/leases/:id` | any subset |
| DELETE 🔒 | `/leases/:id` | |

`monthlyRent` is a whole number of tenge, `>= 0`. Dates are `YYYY-MM-DD`, and `endDate` must not be earlier than `startDate`.

## Cities

| Method | Path | Body |
|---|---|---|
| GET | `/cities`, `/cities/:id`, `/cities/:id/sites` | |
| POST 🔒 | `/cities` | `{ name, region? }`; name unique ignoring case |
| PUT 🔒 | `/cities/:id` | `{ name, region? }` |
| PATCH 🔒 | `/cities/:id` | any subset |
| DELETE 🔒 | `/cities/:id` | `409` while the city has sites |

## Equipment

| Method | Path | Body |
|---|---|---|
| GET | `/equipment` (filters `siteId`, `type`, `status`, `search`), `/equipment/:id` | |
| PUT 🔒 | `/equipment/:id` | `{ type, model, serialNumber, status?, installedAt? }` |
| PATCH 🔒 | `/equipment/:id` | any subset, plus `siteId` to move it to another site |
| DELETE 🔒 | `/equipment/:id` | |

`type` ∈ `antenna, router, switch, power_unit, battery, other`. `status` ∈ `working, faulty, decommissioned`. `serialNumber` is unique.

## Inspections

| Method | Path | Body |
|---|---|---|
| GET | `/inspections` (filters `siteId`, `result`, `from`, `to`), `/inspections/:id` | |
| PUT 🔒 | `/inspections/:id` | `{ inspector, inspectedAt, result, notes? }` |
| PATCH 🔒 | `/inspections/:id` | any subset |
| DELETE 🔒 | `/inspections/:id` | |

`result` ∈ `passed, needs_attention, failed`.

## Stats

`GET /stats/overview` returns site, equipment and recent-inspection counts used by the dashboard tiles.
