# AMSAH CLOTHING STORE

A production-quality e-commerce platform for AMSAH — women's, girls', boys' and
kids' clothing.

Built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4, PostgreSQL and
Prisma.

---

## Quick start

You need **Node.js 20 or newer** and a **PostgreSQL database**.

```bash
# 1. Get the code (the work is on a branch, not the default one)
git clone https://github.com/umarshehzad7734/AMSAH_CLOTHING_STORE.git
cd AMSAH_CLOTHING_STORE
git checkout claude/amsah-ecommerce-platform-x12oj4

# 2. Install dependencies
npm install

# 3. Create your environment file (Windows: Copy-Item .env.example .env)
cp .env.example .env
#    Then open .env and set DATABASE_URL and AUTH_SECRET (see docs/SETUP.md)

# 4. Create the database tables
npm run db:migrate

# 5. Build the Prisma client (migrate does not do this for you)
npm run db:generate

# 6. Load the dummy catalogue so you have something to look at
npm run db:seed

# 7. Start the site
npm run dev
```

Open <http://localhost:3000>.

The seed script prints two sign-in accounts:

| Role     | Email                     | Password        |
| -------- | ------------------------- | --------------- |
| Admin    | `admin@amsah.example`     | `Admin@12345`   |
| Customer | `customer@amsah.example`  | `Customer@12345`|

The admin dashboard is at <http://localhost:3000/admin>.

**Change both passwords before this site goes anywhere near real customers.**

---

## What is real, and what still needs setting up

This matters — nothing below is faked or mocked.

### Fully working right now

- Browsing, categories, subcategories and collections
- Product search by name, SKU, tags, category and colour
- Filtering by category, size, colour, price band, availability and sale
- Sorting by newest, price, popularity and featured
- Product pages with image gallery, zoom, per-variant stock and validation
- Quick view from any listing — pick a size and colour and add to the bag
  without leaving the page
- Customer reviews: written by verified purchasers only, with a rating summary
  and admin moderation
- Shopping bag, including a guest bag that merges into the account on sign-in
- Wishlist — in the browser for guests, in the database for signed-in customers
- Registration, sign in, sign out, password reset flow, profile and address book
- Checkout with server-side validation and server-recalculated totals
- Discount codes: percentage or fixed, minimum order, cap, usage limit, expiry
- **Cash on Delivery orders — completely functional, no setup required**
- Order creation, stock decrement, order confirmation and order tracking
- Customers can cancel their own order while it is still pending or confirmed,
  which returns the items to stock
- The full admin dashboard: analytics, products, categories, inventory, orders,
  customers, coupons, reviews and messages

### Needs your real details (no code changes — just environment variables)

| Feature | What to provide |
| --- | --- |
| WhatsApp button | `NEXT_PUBLIC_WHATSAPP_NUMBER` |
| Call button | `NEXT_PUBLIC_BUSINESS_PHONE` |
| Email address | `NEXT_PUBLIC_BUSINESS_EMAIL` |
| Social links | `NEXT_PUBLIC_INSTAGRAM_URL`, `_FACEBOOK_URL`, `_TIKTOK_URL` |
| Bank transfer payment | `NEXT_PUBLIC_BANK_*` |

Until these hold real values, the site **hides** the relevant button or link
rather than showing an invented number. You can see exactly what is set and what
is not at **Admin → Settings**.

### Prepared, but not connected to a live service

| Feature | Status |
| --- | --- |
| JazzCash | Integration points written; disabled until merchant credentials exist |
| Easypaisa | Integration points written; disabled until merchant credentials exist |
| Email delivery | Templates, triggers and a Resend adapter are written. Set `RESEND_API_KEY` and `NOTIFICATION_FROM_EMAIL` and it starts sending. Until then password reset links are shown on screen. |
| SMS / WhatsApp | Templates and triggers are written; only the delivery adapter is missing, which needs a provider account |
| Image upload | Images are referenced by path from `public/products/` |

These are **not** pretending to work. A disabled payment method does not appear
at checkout, and no payment is ever marked paid without a verified
server-to-server callback.

---

## Placeholder content

Everything currently in the store is sample data, clearly marked as such:

- **Logo** — `public/brand/amsah-logo.svg` is a placeholder wordmark. Replace
  that file (keep the filename) and it updates across the whole site.
- **Product and banner images** — generated SVG placeholders in
  `public/products/` and `public/banners/`, each captioned "PLACEHOLDER IMAGE".
- **Products** — 41 invented products in `scripts/catalog.mjs`. None of the
  names, prices or descriptions represent real AMSAH inventory.
- **Sample order and reviews** — the seed creates one delivered order
  (`AMS-SAMPLE01`) for the sample customer plus three reviews, so the review
  feature is visible straight away. Delete them once you have real orders.
- **Policy pages** — sensible default wording, marked with a notice at the top.

---

## Claude Code on the web

`.claude/hooks/session-start.sh` sets a fresh session up automatically —
dependencies, database, `.env`, Prisma client, migrations and seed data — so
tests, linting and the dev server work as soon as the session starts. It takes
about ten seconds and is safe to re-run.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Create/apply database migrations |
| `npm run db:seed` | Load the dummy catalogue |
| `npm run db:studio` | Browse the database in a GUI |
| `npm run db:reset` | Wipe and rebuild the database (destroys all data) |
| `npm run db:clear-limits` | Clear rate-limit windows (development only) |
| `npm run qa` | Run every browser QA suite |
| `npm run check:notifications` | Check notification templates and behaviour |

### Development QA scripts

With the site running, these drive a real browser against it:

```bash
npm run qa    # runs every suite below, in order
```

Or individually:

```bash
node scripts/e2e-check.mjs      # browse, filter, search, add to bag
node scripts/e2e-auth.mjs       # register, sign in, addresses, profile
node scripts/e2e-checkout.mjs   # checkout, coupons, order, tracking
node scripts/e2e-admin.mjs      # admin sign-in and every management screen
node scripts/e2e-reviews.mjs    # writing, editing and moderating reviews
node scripts/e2e-quickview.mjs  # the quick view modal
node scripts/e2e-security.mjs   # order privacy and sign-in throttling
node scripts/e2e-cancel.mjs     # customer order cancellation
npm run check:notifications     # notification templates and honest-skip
node scripts/a11y-check.mjs     # responsive + accessibility sweep
```

Point them at a different server with `BASE_URL=http://localhost:3100`.
`npm run db:clear-limits` resets the rate limiter, which the suites share.

---

## Project structure

```
prisma/
  schema.prisma          Database schema
  seed.ts                Dummy data loader
scripts/
  catalog.mjs            The dummy product catalogue
  generate-placeholders.mjs  Generates placeholder artwork
  e2e-*.mjs, a11y-check.mjs  Browser QA scripts
src/
  app/
    (shop)/              Storefront: home, shop, product, cart, checkout, account
    (auth)/              Sign in, register, password reset
    admin/               Admin dashboard (login sits outside the dashboard shell)
    actions/             Server Actions — all writes go through these
    api/                 Route handlers for search and wishlist lookups
  components/
    ui/                  Design system primitives
    layout/              Header, footer, navigation, page furniture
    product/             Product cards, gallery, filters, purchase panel
    cart/, checkout/, account/, admin/, home/, providers/
  config/                Site and navigation configuration
  lib/                   Auth, Prisma client, validation, helpers
  server/                Database queries, grouped by area
  proxy.ts               Edge guard for /account and /admin
```

---

## Security notes

- Passwords are hashed with bcrypt (12 rounds) and never logged or echoed back.
- Sessions are signed JWTs in HttpOnly, SameSite=Lax cookies.
- **Prices, discounts, shipping and stock are always recalculated on the
  server** when an order is placed. Nothing the browser says about money is
  trusted.
- Stock is decremented with a conditional update inside the order transaction,
  so two shoppers cannot buy the same last item.
- Every admin action re-checks the admin role against the database. The edge
  guard only provides a fast redirect.
- Order tracking requires both the order number and the checkout email.
- The order confirmation page carries a customer's address and phone number, so
  it is shown only to the browser that placed the order or to the signed-in
  customer who owns it. Anyone else is sent to order tracking, which asks for
  the checkout email.
- Sensitive endpoints are rate limited in the database (so the limit holds
  across multiple server instances): sign-in by email and by IP, registration,
  password reset, discount-code checks, reviews, contact and newsletter forms.
- All input is validated with Zod on the server, regardless of client checks.

---

## Next steps

See **[docs/SETUP.md](docs/SETUP.md)** for step-by-step instructions on:

- Filling in your business details
- Replacing the logo, product images and policy text
- Adding real products
- Deploying to Vercel or Render
- Connecting a payment gateway
