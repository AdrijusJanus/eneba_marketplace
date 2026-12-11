# API

Base URL `http://127.0.0.1:8000/api`. All endpoints return JSON; send `Accept: application/json`.

**Conventions**
- **Money** is always `{ "amount": 12.5, "currency": "EUR" }`.
- **Auth:** `Authorization: Bearer <token>` from register or login (Laravel Sanctum).
- **Guest cart:** `X-Cart-Token: <uuid>`, a random UUID the browser keeps (see Cart).
- **Errors:**
  - `401` not logged in
  - `404` not found
  - `422` validation, `{ "message": "...", "errors": { "field": ["..."] } }`
  - `429` rate limit

## Overview

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/health` | – | `{ "status": "ok" }` |
| GET | `/locale` | – | Current country and currency |
| GET | `/footer` | – | Footer links |
| GET | `/homepage` | – | All homepage sections |
| GET | `/homepage/blocks/{key}` | – | One homepage section |
| GET | `/products` | – | Store listing: filter, search, sort, paginate |
| GET | `/products/filters` | – | Filter options with counts |
| GET | `/products/{id}` | – | Product details with offers |
| POST | `/auth/register` | – (10/min) | Create account, returns token |
| POST | `/auth/login` | – (10/min) | Log in, returns token |
| POST | `/auth/logout` | Bearer | Revoke the current token |
| GET | `/auth/user` | Bearer | Current user |
| GET | `/cart` | Bearer or X-Cart-Token (120/min) | Show cart |
| POST | `/cart/items` | Bearer or X-Cart-Token | Add an offer |
| PATCH | `/cart/items/{item}` | Bearer or X-Cart-Token | Change quantity |
| DELETE | `/cart/items/{item}` | Bearer or X-Cart-Token | Remove a line |
| POST | `/cart/discount` | Bearer or X-Cart-Token | Apply a discount code |
| DELETE | `/cart/discount` | Bearer or X-Cart-Token | Remove the discount code |
| GET | `/checkout/payment-methods` | Bearer | Banks to pay with |
| POST | `/checkout` | Bearer (10/min) | Pay for the cart |
| GET | `/orders` | Bearer | Order history |

## Site data

**`GET /locale`**: `{ "country": { "code": "LT", "flag_url": "https://flagcdn.com/lt.svg" }, "currency": { "code": "EUR" } }`

**`GET /footer`**: `{ "links": [ { "key": "about", "label": "About us", "url": "/about" }, … ] }`

**`GET /homepage`**: `{ "blocks": [ Block, … ] }`. A section that fails or is empty is omitted.
**`GET /homepage/blocks/{key}`**: `{ "block": Block }`, or 404 when the key is unknown or the section is empty or failing.

```json
Block = {
  "key": "best-deals",
  "title": "Best deals",
  "subtitle": "The biggest discounts on the marketplace",
  "store_query": { "collection": "best-deals", "sort": "biggest_discount" },
  "items": [Product, …]          // up to 12
}
```
`store_query` holds the query parameters for `/products` that list the whole section (the "Show all" link).

## Products

```json
Product = {
  "id": 1, "title": "…", "slug": "…", "platform": "Steam", "region": "Global",
  "image_url": null,
  "price": Money, "original_price": Money | null, "discount_percent": 45 | null,
  "rating": 4.5 | null, "sales_count": 120, "release_date": "2026-05-01" | null,
  "offer_id": 71 | null           // cheapest offer in stock; null when sold out
}
```

**`GET /products`**

| Parameter | Type | Notes |
|---|---|---|
| `q` | string ≤100 | Fuzzy name search (typos and partial names) |
| `collection` | homepage section key | `best-sellers`, `best-deals`, `new-releases` or `top-rated`; only that section's products |
| `platforms[]`, `regions[]` | strings | Exact values from `/products/filters` |
| `genres[]` | genre slugs | |
| `price_min`, `price_max` | number ≥0 | |
| `sort` | enum | `relevance`, `newest`, `oldest`, `name_asc`, `name_desc`, `best_selling`, `top_rated`, `biggest_discount`. Default: `relevance` with `q`, otherwise `newest` |
| `page`, `per_page` | int | `per_page` 1–48, default 24 |

Response: Laravel pagination (`data`, `links`, `meta` with `current_page`, `last_page`, `per_page`, `total`, `from`, `to`) plus `"collection": { "key": "best-deals", "title": "Best deals" } | null`. An unknown `collection` or `sort` returns 422.

**`GET /products/filters`**
```json
{
  "platforms": [{ "value": "Steam", "count": 8 }],
  "regions":   [{ "value": "Europe", "count": 15 }],
  "genres":    [{ "value": "rpg", "label": "RPG", "count": 4 }],
  "price":     { "min": 4.22, "max": 68.68, "currency": "EUR" }
}
```
The counts cover all active products; they do not react to the other filters.

**`GET /products/{id}`**: `{ "data": Product + { "description", "developer", "publisher", "genres": [{ "slug", "name" }], "offers": [Offer] } }`. Offers include only available ones (active, in stock), cheapest first. Returns 404 for missing or inactive products.
`Offer = { "id", "seller": { "name", "rating", "reviews_count" }, "price": Money, "stock" }`

## Auth

**`POST /auth/register`** `{ "email", "password", "password_confirmation" }`
- `email` must be unique.
- `password` needs at least 8 characters, with letters and numbers.
- Returns `201 { "token": "…", "user": { "id", "email" } }`.

**`POST /auth/login`** `{ "email", "password" }` → `200 { "token", "user" }`. Wrong credentials return 422 on `email` ("The email or password is incorrect.").

**`POST /auth/logout`** → `204`, revokes the token used. **`GET /auth/user`** → `{ "data": { "id", "email" } }`.

## Cart

Every cart endpoint works for logged-in users (Bearer) and for guests (`X-Cart-Token`, which must be a UUID; anything else is ignored).
- **Both headers sent:** the guest cart is merged into the user's cart and deleted.
- **Neither header sent:** `GET` returns an empty cart, and changes return 422 on `cart`.
- **No cart yet:** a guest's cart is created on the first change; `GET` does not create one.

Every endpoint returns the whole cart (`201` for add, `200` otherwise):
```json
{ "data": {
  "items": [{
    "id": 5, "quantity": 2, "max_quantity": 10, "available": true,
    "product": { "id", "title", "platform", "region", "image_url" },
    "offer": { "id", "seller_name", "stock" },
    "unit_price": Money, "line_total": Money
  }],
  "discount": { "code": "WELCOME10", "description": "10% off", "applied": true, "message": null } | null,
  "summary": { "items_count": 2, "subtotal": Money, "discount": Money, "total": Money, "can_checkout": true }
} }
```

| Request | Body | Rules |
|---|---|---|
| `POST /cart/items` | `{ "offer_id", "quantity"? }` | Quantity 1–10, default 1; adds to an existing line. 422 if the offer is unavailable or the quantity exceeds stock or 10 |
| `PATCH /cart/items/{item}` | `{ "quantity" }` | 1–10, within stock |
| `DELETE /cart/items/{item}` | – | 404 if the item is not in the caller's cart |
| `POST /cart/discount` | `{ "code" }` | 422 if unknown, expired, inactive or below the minimum subtotal |
| `DELETE /cart/discount` | – | |

Unavailable lines (`available: false`) are excluded from totals and make `can_checkout` false. A discount that no longer applies stays attached, with `applied: false` and a `message`.

## Checkout and orders

**`GET /checkout/payment-methods`**: `{ "data": [{ "key": "swedbank", "name": "Swedbank" }, …] }` (from `config/payments.php`).

**`POST /checkout`** `{ "payment_method": "<bank key>" }`. Payment is simulated: the order is created as `paid`.
- **Errors:** 422 on `payment_method` (missing or unknown bank) or on `cart` (empty, or stock changed).
- **On success:** stock is lowered, the cart is emptied, and the product keys are emailed. Keys are never in the response.
```json
201 { "data": { "number": "ORD-261211-CK20AS", "email": "…", "total": Money,
                "items": [{ "title": "…", "quantity": 1 }] } }
```

**`GET /orders`**: the user's orders, newest first, not paginated.
```json
{ "data": [{
  "id": 3, "number": "ORD-…", "title": "Game + 2 more", "status": "paid",
  "payment_method": { "key": "seb", "name": "SEB" },
  "total": Money, "items_count": 3, "created_at": "2026-12-11T22:49:00+00:00"
}] }
```
`title` is the first product, `"Game × 2"` for several copies, or `"Game + N more"` for several products. `created_at` is the payment time.

Known gaps in the API (simulated payment, emails written to the log, no token expiry, unpaginated order history, filter counts) are listed in [architecture.md](architecture.md#unfinished-parts-workarounds-and-technical-debt).
