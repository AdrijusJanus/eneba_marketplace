# Database

MySQL database `eneba_marketplace`, managed by Laravel migrations in `backend/database/migrations/`. Money columns are `DECIMAL(10,2)` in the marketplace currency (EUR, from `config/marketplace.php`).

## Relationships

```
users 1──1 carts (user cart)          carts 1──* cart_items *──1 offers
users 1──* orders 1──* order_items    carts *──1 discount_codes (optional)
products 1──* offers                  order_items *──1 products / offers (nullable, kept as a copy)
products *──* genres (genre_product)
```

## Catalogue

### `products`
| Column | Type | Notes |
|---|---|---|
| id | bigint PK | |
| title | string | |
| slug | string, unique | |
| platform | string(50) | e.g. Steam, Xbox |
| region | string(50) | default `Global` |
| image_url | string, null | seeded products have none |
| description | text, null | |
| developer, publisher | string, null | |
| price | decimal | cheapest available offer's price (kept in sync, see below) |
| original_price | decimal, null | when higher than `price`, the product counts as discounted |
| sales_count | unsigned int, indexed | drives "Best sellers" |
| rating | decimal(3,2), null, indexed | drives "Top rated" |
| release_date | date, null, indexed | drives "New releases" and newest/oldest sorting |
| is_active | bool, indexed | inactive products are hidden everywhere |

`Product::syncPriceFromOffers()` sets `price` to the lowest available offer. It runs from `Offer` `saved`/`deleted` events. A product with no available offer keeps its last price.

### `offers`
A seller's listing of a product.

| Column | Type | Notes |
|---|---|---|
| id | bigint PK | |
| product_id | FK → products, cascade delete | |
| seller_name | string(100) | sellers are plain text, there is no sellers table |
| seller_rating | decimal(3,2), null | |
| seller_reviews_count | unsigned int | |
| price | decimal | |
| stock | unsigned int | lowered at checkout |
| is_active | bool | |

Index: `(product_id, is_active, price)`. "Available" means `is_active = 1 AND stock > 0`.

### `genres` and `genre_product`
`genres`: `id`, `name` (50), `slug` (50, unique). `genre_product` is the pivot table, with primary key `(genre_id, product_id)` and both foreign keys cascading.

## Cart

### `discount_codes`
| Column | Type | Notes |
|---|---|---|
| code | string(50), unique | stored upper-case |
| type | string(10) | `percent` or `fixed` |
| value | decimal | percent, or amount off |
| min_subtotal | decimal, null | minimum cart subtotal |
| expires_at | timestamp, null | |
| is_active | bool | |

The discount is capped at the subtotal.

### `carts`
| Column | Type | Notes |
|---|---|---|
| user_id | FK → users, **nullable**, unique, cascade delete | set for a user's cart |
| guest_token | uuid, **nullable**, unique | set for a guest's cart |
| discount_code_id | FK → discount_codes, null on delete | |

A cart belongs to either a user or a guest. Guest carts untouched for 30 days are removed by `model:prune` (`Cart` uses `MassPrunable`; items go with them via cascade).

### `cart_items`
`cart_id` (FK, cascade), `offer_id` (FK → offers, cascade), `quantity` (1–10). Unique `(cart_id, offer_id)`: adding the same offer again raises the quantity.

## Orders

### `orders`
| Column | Type | Notes |
|---|---|---|
| user_id | FK → users, cascade delete | |
| number | string(20), unique | `ORD-YYMMDD-XXXXXX` |
| email | string | copy of the buyer's email, where keys were sent |
| payment_method | string(50) | bank key from `config/payments.php` |
| status | string(20) | only `paid` is used (`Order::STATUS_PAID`) |
| discount_code | string(50), null | copy of the code text |
| subtotal, discount, total | decimal | |
| currency | char(3) | |
| paid_at | timestamp, null | |

### `order_items`
A snapshot of what was bought, so later price or product changes don't alter past orders.

| Column | Type | Notes |
|---|---|---|
| order_id | FK, cascade delete | |
| product_id, offer_id | FK, nullable, null on delete | |
| product_title, seller_name | string | copies |
| unit_price, line_total | decimal | |
| quantity | unsigned smallint | |
| keys | json | one generated key per copy, **unencrypted** |

## Users and framework tables

- `users`: Laravel default. `name` was made nullable because registration only asks for an email and password. `password` is hashed.
- `personal_access_tokens`: Sanctum API tokens.
- Laravel framework tables: `password_reset_tokens` (unused), `sessions`, `cache`, `cache_locks`, `jobs`, `job_batches` and `failed_jobs`. Sessions, cache and queue use the database driver.

## Seed data

`php artisan db:seed` (`DatabaseSeeder`) creates:
- 40 products (faker data, no images).
- Genres, 1–3 per product.
- Descriptions plus 1–5 offers per product. The first offer is at the product's price, the others marked up 2–35%.
- The user `test@example.com` (password `password`).
- These discount codes:

| Code | Rule |
|---|---|
| WELCOME10 | 10% off |
| SAVE5 | €5 off orders from €20 |
| BIGDEAL20 | 20% off orders from €100 |
| EXPIRED15 | 15%, already expired (for testing) |

See [architecture.md](architecture.md#unfinished-parts-workarounds-and-technical-debt) for data-related debt: unencrypted keys, denormalised price sync, and guest-cart pruning that depends on the scheduler.
