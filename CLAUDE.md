# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

AMSAH Clothing Store — a Next.js 16 / Prisma / PostgreSQL e-commerce platform.
See `README.md` for the feature list and `docs/SETUP.md` for the handover guide
written for a non-developer owner.

## Commands

```bash
npm run dev                    # development server
npm run build                  # prisma generate + next build
npm run typecheck              # tsc --noEmit
npm run lint                   # eslint

npm run db:migrate             # create + apply a migration
npm run db:seed                # load the dummy catalogue (safe to re-run)
npm run db:studio              # browse the database
npm run db:reset               # wipe and rebuild (destroys all data)
npm run db:clear-limits        # clear rate-limit windows (dev only)
```

### Testing

There is no unit-test framework. Verification is done by driving a real browser
with Playwright against a running server.

```bash
npm run qa                     # every suite, against localhost:3000
BASE_URL=http://localhost:3100 npm run qa    # against a production build

# One suite at a time:
node scripts/e2e-check.mjs      # browse, filter, sort, search, add to bag
node scripts/e2e-auth.mjs       # register, sign in, addresses, profile
node scripts/e2e-checkout.mjs   # checkout, coupons, order, tracking
node scripts/e2e-admin.mjs      # admin sign-in and every management screen
node scripts/e2e-reviews.mjs    # writing, editing, moderating reviews
node scripts/e2e-quickview.mjs  # quick view modal
node scripts/e2e-security.mjs   # order privacy, sign-in throttling
node scripts/e2e-cancel.mjs     # customer order cancellation
node scripts/a11y-check.mjs     # 19 routes x 3 viewports
npm run check:notifications     # notification templates and honest-skip
```

The suites share one IP bucket for rate limiting, so `qa.sh` clears the limiter
before and after. If you run a suite directly and hit "Too many sign-in
attempts", run `npm run db:clear-limits`.

### Environment quirks

- `.claude/hooks/session-start.sh` prepares a fresh remote container:
  dependencies, PostgreSQL, the `amsah` role and database, a generated `.env`,
  the Prisma client, migrations and the seed. It is idempotent, so run it by
  hand if something is missing:
  `CLAUDE_CODE_REMOTE=true ./.claude/hooks/session-start.sh`
- PostgreSQL may not be running: `service postgresql start`.
- Playwright uses the preinstalled Chromium via
  `executablePath: "/opt/pw-browsers/chromium"` — every script already does
  this. Never run `playwright install`.
- `bash scripts/restart-prod.sh 3100` rebuilds nothing but kills stray
  `next-server` processes and starts `next start` on a port. A server left
  running against a deleted `.next` serves 500s for CSS chunks and makes the
  a11y sweep report nonsense.

## Prisma 7 specifics

Not the same as Prisma 5/6 — this trips people up:

- **The connection URL is NOT in `schema.prisma`.** It lives in
  `prisma.config.ts` for the CLI, and reaches the app through the `@prisma/adapter-pg`
  driver adapter in `src/lib/prisma.ts`. Adding `url = env("DATABASE_URL")` back
  to the schema is a validation error.
- The client generates to `src/generated/prisma`, which is gitignored and
  rebuilt by `npm run build`. It is excluded from ESLint.
- **`prisma migrate dev` does NOT generate the client** with this custom output
  path. A fresh clone needs `npm run db:migrate` *and* `npm run db:generate`
  before anything runs — without the second, every import of
  `@/generated/prisma` fails. Same after changing `schema.prisma`.

## Architecture

### Money

Every amount is an **integer number of whole PKR**. No floats, no decimals, no
currency library. `formatPrice()` in `src/lib/utils.ts` is the only place that
renders one.

### The security boundary is the server, always

`src/server/orders.ts#placeOrder` recomputes item prices, the discount, shipping
and the total from the database. The browser's idea of any of those is ignored.
Stock is decremented with a conditional `updateMany` inside the order
transaction so two shoppers cannot buy the same last item.

`src/proxy.ts` (Next 16's `proxy`, formerly `middleware`) only does a fast
redirect for signed-out visitors. The real guard is `requireUser()` /
`requireAdmin()` in `src/lib/auth.ts`, which re-reads the user from the database
on every call. Every admin Server Action calls `requireAdmin()` first.

### Layer boundaries

- `src/server/*` — database queries, marked `server-only`. Never import from a
  Client Component.
- `src/app/actions/*` — Server Actions; all writes go through these.
- `src/lib/*` — helpers. `payments.ts`, `rate-limit.ts`, `order-access.ts` and
  `notifications/providers.ts` are `server-only`.
- `*.shared.ts` (`products.shared.ts`, `admin.shared.ts`, `payments.shared.ts`)
  exist purely to give Client Components constants without dragging Prisma into
  the browser bundle. Put anything a client needs there, not in the main module.

### Route groups

- `(shop)` — storefront, wrapped in cart/wishlist/toast providers.
- `(auth)` — sign in, register, password reset.
- `admin/(dashboard)` — the admin shell. **`admin/login` deliberately sits
  outside this group**, because the dashboard layout redirects signed-out
  visitors to it and nesting them would loop.

### Cart identity

A cart belongs to a signed-in user, or to an anonymous browser via the
`amsah_guest` cookie. `mergeGuestCart()` folds the guest cart into the account
on sign-in or registration. `getCart()` is safe in Server Components;
`getOrCreateCart()` writes a cookie so it is only callable from a Server Action
or Route Handler.

## Conventions that the linter enforces

### No setState inside an effect

`react-hooks/set-state-in-effect` is on. The codebase uses:

- **Render-time state adjustment** for derived state (compare a stored previous
  value to the current prop and call setState during render). See
  `cart-provider.tsx`, `header.tsx`, `product-purchase.tsx`.
- **`useSyncExternalStore`** for anything outside React —
  `src/lib/use-mounted.ts` for the portal mount check,
  `src/lib/local-wishlist.ts` for the guest wishlist in localStorage.
- setState inside an async callback (not the effect body) when a fetch is
  involved — see `search-dialog.tsx` and `quick-view.tsx`.

### Forms echo their values back

React resets an uncontrolled form once its action resolves, which silently wipes
whatever the user typed on any validation error. Every form action returns
`values` via `echoValues(formData)` and every input reads
`state.values?.field ?? fallback`. Selects and checkboxes are held in React
state instead, because an unchecked box is absent from the submitted data.

`FormState` lives in `src/lib/form-state.ts`, **not** in a `"use server"` file —
those may only export async functions, and a plain constant there breaks the
module for any Client Component importing it.

## Product principles

These are deliberate and should not be "fixed" without asking:

1. **Never invent business data.** `isPlaceholder()` in `src/config/site.ts`
   detects unset contact details, social links and bank details. When a value is
   still a placeholder the UI **hides** the button or link entirely rather than
   showing a fake number. Admin → Settings reports what is and is not set.

2. **Never fake an integration.** JazzCash and Easypaisa have their structure in
   `src/lib/payments.ts` but return an explicit failure and do not appear at
   checkout until real merchant credentials exist. Notifications return
   `{ status: "skipped", reason }` with no provider configured — nothing ever
   claims a message was sent. Cash on Delivery works with no configuration.

3. **Placeholder content is labelled as such.** Product artwork is generated SVG
   captioned "PLACEHOLDER IMAGE" (`scripts/generate-placeholders.mjs`), the
   catalogue in `scripts/catalog.mjs` is invented, and policy pages carry a
   `<PolicyNotice />` until the real wording replaces them.

## Rate limiting

`src/lib/rate-limit.ts` is a fixed-window limiter stored in Postgres, not
memory, so the limit holds across multiple server instances. Sign-in is strict
per email (8 / 15 min — the limit that stops account takeover) and loose per IP
(60 / 15 min, because offices and mobile carriers share addresses). A correct
password clears the counter.

## Order access

The confirmation page carries a customer's address and phone number, so an order
number alone is not enough to see it. `src/lib/order-access.ts` records orders
placed by a browser in an httpOnly cookie; the page is shown to that browser or
to the signed-in owner, and anyone else is redirected to `/track-order`, which
requires the checkout email. Customer-initiated cancellation uses the same
ownership check.
