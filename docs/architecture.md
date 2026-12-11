# Architecture

A game-key marketplace: visitors browse and search products, compare sellers' offers, fill a cart (with or without an account), pay with a (simulated) bank payment and receive product keys by email.

| Part | Stack | Runs at |
|---|---|---|
| `frontend/` | React 19, TypeScript, Vite, react-router-dom 7 | `http://localhost:5173` |
| `backend/` | Laravel 13 (PHP ^8.3), Laravel Sanctum 4 | `http://127.0.0.1:8000` |
| Database | MySQL, database `eneba_marketplace` | — |

The frontend is a single-page app that talks to the backend only through the JSON API under `/api` (see [api.md](api.md)). CORS allows `http://localhost:5173` and `http://127.0.0.1:5173`. The schema is in [database.md](database.md).

## Running locally

```bash
# backend
cd backend
php artisan migrate --seed      # 40 products, genres, offers, discount codes, test@example.com
php artisan serve               # http://127.0.0.1:8000

# frontend
cd frontend
npm install
npm run dev                     # http://localhost:5173
```

The frontend calls the API at the relative path `/api`. In development, Vite proxies `/api` to `http://127.0.0.1:8000` (`frontend/vite.config.ts`). In production, Laravel serves the frontend from the same domain. Set `VITE_API_URL` only to use an API on another domain, and include `/api` in it.

## Deployment (Render + Aiven MySQL)

One Docker web service runs both parts, using the root `Dockerfile` and `start.sh`.

- **Build:**
  1. A Node 22 stage runs `npm ci && npm run build` in `frontend/`.
  2. The PHP 8.4 stage (with `pdo_mysql`) runs `composer install --no-dev --optimize-autoloader`.
  3. The build output is copied into `backend/public/`, next to Laravel's `index.php`.
- **Start** (`start.sh`):
  1. `config:clear`, then `migrate --force`.
  2. `db:seed --force`, which only adds missing sample data; the test user is skipped in production.
  3. PHP's built-in server starts from `backend/public` on `0.0.0.0:$PORT`, using Laravel's router script and 4 workers.
- **Routing:** real files (`/assets/*`, `/favicon.svg`) are served directly, and `/api/*` goes to the API. Any other URL returns `index.html` (`routes/web.php`), so client-side routes survive a page refresh. Unknown `/api/*` URLs stay JSON 404s.
- **Environment variables to set on Render:**

  | Variable | Value |
  |---|---|
  | `APP_KEY` | output of `php artisan key:generate --show`. Without it, a temporary key is generated on each start |
  | `APP_URL` | the Render URL |
  | `DB_CONNECTION` | `mysql` |
  | `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | from Aiven (or `DB_URL` with Aiven's service URI) |
  | `MYSQL_ATTR_SSL_CA` | optional: path to Aiven's `ca.pem`, e.g. as a Render secret file at `/etc/secrets/ca.pem`. Enables certificate verification |

  The image already defaults `APP_ENV=production`, `APP_DEBUG=false`, `LOG_CHANNEL=stderr`, `SESSION_DRIVER=cookie` and `MAIL_MAILER=log`.
- **Database SSL** (`config/database.php`):
  - SSL is on automatically for any host other than localhost/127.0.0.1; `DB_SSL` overrides this.
  - With `MYSQL_ATTR_SSL_CA` set, the server certificate is verified.
  - Without it, the system CA bundle is passed only so that the driver requests SSL, and verification is off.
  - Disabling verification on its own does **not** make PHP request SSL; this was tested against a server without SSL.

## Backend

```
backend/app/
  Http/Controllers/Api/   thin controllers, one per area
  Http/Requests/          Form Request validation (one class per input)
  Http/Resources/         JSON shapes: Product, ProductDetail, Offer, User
  Models/                 Eloquent models (see database.md)
  Services/
    Homepage/             HomepageService + one block class per homepage section
    Store/                ProductCatalog (filter, search, sort, paginate) + ProductSort enum
    Search/               FuzzyMatcher (typo-tolerant name matching)
    Cart/                 CartService (cart rules, guest carts, totals)
    Checkout/             CheckoutService (turns the cart into a paid order)
  Mail/OrderCompleted.php email with the product keys
config/
  homepage.php            homepage section registry (order, title, limit, block class)
  marketplace.php         country (LT), currency (EUR), flag image URL
  payments.php            banks offered at checkout
  navigation.php          footer links
```

Controllers validate input with Form Requests, call a service and return JSON. Business rules live in the services.

### Key flows

**Homepage sections.** `config/homepage.php` lists the sections (best sellers, best deals, new releases, top rated). Each section has a block class extending `HomepageBlock`. The class says which products belong to the section (`filter()`) and in what order (`sort()`, a `ProductSort` value). The homepage shows the first 12. The same filter and sort also power the store's `?collection=<key>` view behind each section's "Show all" button, so the two always match. A block that throws an error or has no items is left out and the error is logged, so one broken section does not break the page.

**Store and search.** `ProductCatalog::search()` applies these filters to active products: collection, platform, region, genre and price range. With a search query `q`, it loads the titles that pass the filters. `FuzzyMatcher` ranks them (it tolerates typos and partial names, using edit distance against whole titles, words and word prefixes). Only matches are kept, at most 500, ordered by score when sorting by relevance. Results are paginated: 24 per page by default, up to 48.

**Prices and offers.** A product can have many seller offers. `products.price` is a denormalised copy of the cheapest available offer (active, stock > 0). Saving or deleting an offer re-syncs it through model events. Product cards also get `offer_id`, the cheapest in-stock offer, so "Add to cart" works straight from a card.

**Cart.** A cart belongs either to a user or to a guest:
- **Guests:** the browser creates a random UUID (`localStorage.cart_token`) and sends it in the `X-Cart-Token` header. Nothing is stored until the first item is added.
- **On login:** the next cart request carries both the Bearer token and the guest token. `CartService` then merges the guest cart into the user's cart. Quantities of the same offer add up, capped at 10. The user's own discount code wins over the guest's. The guest cart is then deleted.
- **Money:** amounts are calculated in cents.
- **Unavailable lines:** items whose offer is inactive or out of stock are marked `available: false`. They are excluded from totals and block checkout.
- **Discount codes:** codes are re-checked every time the cart is shown, for expiry and minimum subtotal.

**Checkout.** Checkout requires login. `CheckoutService::placeOrder()` runs in one database transaction:
1. Locks the offers and re-checks their stock.
2. Creates an `orders` row (status `paid`, number `ORD-YYMMDD-XXXXXX`).
3. Creates `order_items` with a copy of title, seller and price, plus one generated key (`XXXXX-XXXXX-XXXXX`) per copy.
4. Lowers the offers' stock.
5. Empties the cart.

After the transaction commits, the keys are emailed (`OrderCompleted`). Keys are never returned by the API.

**Auth.** Sanctum personal access tokens. Register and login return a token. The frontend stores it in `localStorage.auth_token` and sends it as `Authorization: Bearer …`.

### Scheduled tasks

`routes/console.php` runs `model:prune` for `Cart` daily: guest carts not touched for 30 days are deleted.

### Tests

PHPUnit feature tests per area (homepage, locale, footer, product list/detail, auth, cart, checkout, order history), plus a unit test for `FuzzyMatcher`. See "Technical debt" below for how they are run.

## Frontend

```
frontend/src/
  App.tsx        providers + routes
  layouts/       MainLayout, AuthLayout, CheckoutLayout, AccountLayout
  pages/         one component per route
  components/    Header/, Footer/, Store/, Product/, Cart/, Checkout/, Auth/, ProductCard, ProductCarousel
  context/       AuthProvider, CartProvider, AddedToCartProvider (+ their context objects)
  hooks/         useAuth, useCart, useAddedToCart, useCheckoutStep, useHomepage, useStoreQuery
  services/      one module per API area; http.ts holds the shared request helper
  types/         TypeScript types mirroring the API responses
  utils/         money formatting, email validation
```

### Routes

| Path | Layout | Page | Notes |
|---|---|---|---|
| `/` | Main (header + footer) | Homepage | Sections from `/api/homepage`; "Show all" links to the store |
| `/store` | Main | StorePage | Filters, sort, search, page and collection are kept in the URL |
| `/product/:id` | Main | ProductPage | Details, offer comparison, Add to cart / Buy now |
| `/login`, `/register` | Auth (logo only + footer) | LoginPage, RegisterPage | Return to `location.state.from` after success |
| `/cart` | Checkout, step 1 | CartPage | Works for guests |
| `/checkout` | Checkout, step 2 | CheckoutPage | Requires login; progress bar moves to step 3 after paying |
| `/orders` | Account (logo + profile menu) | OrdersPage | Requires login |

### State

- **AuthProvider:** holds the token and user. On page load it confirms a saved token with `GET /api/auth/user`.
- **CartProvider:** loads the cart for the current owner (login token, or guest) and exposes `addItem`, `updateItem`, `removeItem`, `applyDiscount`, `removeDiscount` and `reload`. Each change keeps the cart the server returns.
- **AddedToCartProvider:** renders the "Added to cart" dialog once for the whole app.
- **Data loading:** async effects store their result tagged with the key it was loaded for (e.g. `{ token, cart }`), so stale responses are ignored without calling setState synchronously inside effects.

### Styling

Plain CSS per component or page. Shared colours and layout tokens are in `index.css`:
- page bands: `--band-1` and `--band-2`
- violet scale and `--accent`
- `--field-*` for form fields
- `--page-inline` for the centred 1600px content width

Buttons have square corners, except the round cart and profile icons.

## Unfinished parts, workarounds and technical debt

**Simulated or placeholder features**
- **Payment is simulated.** Choosing a bank marks the order `paid` immediately. There is no payment provider, so the only order status ever written is `paid`.
- **Product keys are random strings** generated at checkout, not real keys from sellers.
- **No admin or seller tools.** Products, offers, genres and discount codes only come from seeders and factories. Seeded data is faker text, and every product has `image_url = null`, so cards show a letter placeholder.
- **Footer links are imitation.** `config/navigation.php` has URLs (`/about`, `/faq`, …) but the frontend renders them as plain text, and no such pages exist.
- **Locale is fixed** to LT/EUR from config. There is no country or currency switching and no price conversion.
- **Auth is minimal.** No password reset, email verification or profile editing. The `password_reset_tokens` table and the `users.name` column exist but are unused.
- **No frontend 404 route.** Unknown paths match no route and render a blank page.

**Configuration and environment workarounds**
- **`APP_KEY` is empty in `backend/.env`.**
  - Tests use their own key from `phpunit.xml`, so they are not affected.
  - Encrypted casts have not been used, so `order_items.keys` is stored as plain JSON.
  - Run `php artisan key:generate` locally and set `APP_KEY` on Render, then consider encrypting the keys.
- **Email goes to the log.** `MAIL_MAILER=log` writes the order email to `storage/logs/laravel.log`. The email is sent synchronously inside the checkout request, not queued, although `QUEUE_CONNECTION=database` is configured. If sending fails, the error is reported, but the order stays paid and there is no way to resend the keys.
- **Tests need MySQL.** `phpunit.xml` is set to SQLite in memory, but the local PHP has no SQLite driver. Tests are run against a separate MySQL database instead. Never run them against the real database, because `RefreshDatabase` wipes it:
  ```bash
  DB_CONNECTION=mysql DB_DATABASE=eneba_marketplace_test php artisan test
  ```
- **Guest-cart pruning needs the Laravel scheduler running** (`php artisan schedule:work` locally). The Docker container does not run a scheduler, so on Render abandoned guest carts accumulate until one is added, e.g. a Render cron job running `php artisan schedule:run`.
- **The deployment uses PHP's built-in web server** (`php -S` with 4 workers), as requested for simplicity. It is not a production-grade server; nginx + PHP-FPM, or Octane, would handle more traffic.
- **Sample data is seeded into production.** `db:seed` runs on every start and fills an empty database with the faker catalogue and discount codes. Faker is therefore a production dependency.
- **The database certificate is not verified unless `MYSQL_ATTR_SSL_CA` is set.** The connection is encrypted, but not authenticated.
- **`laravel/framework` has 6 medium-severity security advisories** (`composer audit`); it should be updated before relying on the deployment.
- **CORS origins are hardcoded** to the local Vite addresses in `config/cors.php`. Production is same-origin, and development goes through the Vite proxy, so CORS currently only matters if `VITE_API_URL` points at another domain.
- **Laravel Boost is not installed.** `backend/CLAUDE.md` asks for it.

**Security**
- Sanctum tokens never expire (`sanctum.expiration = null`). They are kept in `localStorage`, which any XSS can read.
- A guest cart is only as private as its UUID token; there is no further ownership check.

**Scalability and correctness**
- **Search loads every candidate title into PHP** and ranks it in memory, capped at 500 matches. This is fine for the seeded 40 products but won't scale to a large catalogue; a full-text or search index would be needed.
- **`products.price` can go stale.** It is synced only through Eloquent model events. Query-builder updates on offers (e.g. `Offer::whereKey(...)->update(...)`, `increment`) bypass the events.
- **Filter counts ignore the active filters.** The store sidebar's counts (`/api/products/filters`) are totals over all active products, not over the current filters, search or collection.
- **Order history is not paginated.**
- **Discount codes have no usage limits** (per user or total).

**Frontend consistency**
- **Two API helpers.** The `auth`, `cart`, `checkout` and `orders` services use the shared `apiRequest()` helper (typed errors for 401/422/429). The `homepage`, `store`, `product`, `footer` and `locale` services use their own `fetch` helpers with simpler error handling.
- **Unused template assets** remain in `src/assets/`: `hero.png`, `react.svg`, `vite.svg`.
