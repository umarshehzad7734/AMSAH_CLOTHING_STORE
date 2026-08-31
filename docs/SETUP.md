# AMSAH — Setup & Handover Guide

This guide assumes no prior Next.js, database or deployment experience. Each
section says **where**, **what**, **how** and **why**.

---

## Contents

1. [Running the site on your own computer](#1-running-the-site-on-your-own-computer)
2. [Filling in your business details](#2-filling-in-your-business-details)
3. [Replacing the logo](#3-replacing-the-logo)
4. [Replacing product images](#4-replacing-product-images)
5. [Adding your real products](#5-adding-your-real-products)
6. [Removing the dummy data](#6-removing-the-dummy-data)
7. [Editing the policy pages](#7-editing-the-policy-pages)
8. [Shipping charges](#8-shipping-charges)
9. [Payment methods](#9-payment-methods)
10. [Deploying to the internet](#10-deploying-to-the-internet)
11. [Things that still need a service connected](#11-things-that-still-need-a-service-connected)
12. [Troubleshooting](#12-troubleshooting)

---

## 1. Running the site on your own computer

### What you need first

- **Node.js 20 or newer** — download from <https://nodejs.org> (take the LTS version).
- **PostgreSQL** — either installed locally, or a free hosted database from
  [Neon](https://neon.tech) or [Supabase](https://supabase.com). Hosted is
  easier; they give you a connection string and you are done.

### Steps

**WHERE:** a terminal, in the project folder.

```bash
npm install
```

*WHY: downloads all the code libraries the project depends on.*

**WHERE:** the project folder.
**WHAT:** create your settings file.

```bash
cp .env.example .env
```

*WHY: `.env` holds your database password and secret keys. It is deliberately
excluded from Git so your secrets are never uploaded anywhere.*

**WHERE:** open `.env` in any text editor.
**WHAT:** set these two lines.

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
AUTH_SECRET="a-long-random-string"
```

To generate a good `AUTH_SECRET`, run this and paste the output:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

*WHY: `DATABASE_URL` tells the site where your database is. `AUTH_SECRET` signs
the cookie that keeps customers logged in — if it is weak or shared, someone
could forge a login.*

**WHAT:** create the database tables and load the sample catalogue.

```bash
npm run db:migrate
npm run db:seed
```

**WHAT:** start the site.

```bash
npm run dev
```

Open <http://localhost:3000>. Sign in to the admin at
<http://localhost:3000/admin> with the details the seed script printed.

---

## 2. Filling in your business details

**WHERE:** `.env`
**WHAT:** replace the placeholder values.
**HOW:** edit the file and restart the site (`Ctrl+C`, then `npm run dev`).

```env
# Digits only, international format, no "+". 0300 1234567 becomes 923001234567.
NEXT_PUBLIC_WHATSAPP_NUMBER="923001234567"

NEXT_PUBLIC_BUSINESS_PHONE="+92 300 1234567"
NEXT_PUBLIC_BUSINESS_EMAIL="hello@amsah.pk"
NEXT_PUBLIC_BUSINESS_ADDRESS="Shop 12, Main Boulevard, Lahore"

NEXT_PUBLIC_INSTAGRAM_URL="https://instagram.com/your-real-handle"
NEXT_PUBLIC_FACEBOOK_URL="https://facebook.com/your-real-page"
NEXT_PUBLIC_TIKTOK_URL="https://tiktok.com/@your-real-handle"
```

*WHY: until these are real, the site **hides** the WhatsApp button, the call
button and the social icons. That is deliberate — it is better to show nothing
than a number that does not work.*

**Check your work:** go to **Admin → Settings**. Anything still unset shows a
"Needs a real value" badge.

---

## 3. Replacing the logo

**WHERE:** `public/brand/`
**WHAT:** three files.

| File | Used for | Notes |
| --- | --- | --- |
| `amsah-logo.svg` | Header, light backgrounds | Dark logo on transparent |
| `amsah-logo-light.svg` | Footer, admin sidebar | Light/white logo on transparent |
| `amsah-mark.svg` | Browser tab icon | Square |

**HOW:** overwrite these files with your real logo, **keeping the same
filenames**. SVG is best; PNG works if you rename the file and update the two
`src` paths in `src/components/layout/logo.tsx`.

*WHY: the logo is loaded as an image file, never redrawn as text. Swapping the
file updates it everywhere at once — header, footer, admin and social previews.*

---

## 4. Replacing product images

**WHERE:** `public/products/`

**HOW (simplest, works today):**

1. Save your photos into `public/products/` with clear names, e.g.
   `meher-lawn-suit-1.jpg`.
2. In the admin, open the product, and under **Images** enter the path exactly
   as `/products/meher-lawn-suit-1.jpg`.
3. Add alt text describing the garment — this is what a screen reader announces
   and what search engines read.

**Recommended:** portrait images around 900 × 1200 pixels, under 300 KB each.
Next.js optimises and resizes them automatically.

**Banners** live in `public/banners/` and are referenced the same way. The
homepage hero is `hero-main.svg` — replace it with `hero-main.jpg` and update
the `src` in `src/components/home/hero.tsx`.

*WHY not upload directly in the browser? Uploading needs a file-storage service
(Cloudinary, UploadThing, S3). That is a small piece of work once you choose a
provider — see section 11.*

---

## 5. Adding your real products

**WHERE:** Admin → Products → **Add product**.

Fill in:

- **Name, SKU, description** — the SKU must be unique.
- **Price** and optionally **Sale price** (leave blank if not on sale).
- **Category** and **Subcategory**.
- **Images** — paths, as in section 4.
- **Sizes, colours and stock** — one row per combination. This is what customers
  actually buy, and each row has its own stock count.
- **Status** — `Draft` while you work on it, `Active` to put it on sale.
- **Tags** — comma separated. These feed search and filters, so include fabric,
  occasion and season words.

*WHY per-variant stock: a customer can only buy a size and colour that is
actually in stock, and the number goes down automatically when they order.*

---

## 6. Removing the dummy data

Once you have real products in, remove the samples.

**Option A — start completely fresh (destroys everything, including orders):**

```bash
npm run db:reset
```

Then say **no** when it offers to run the seed script.

**Option B — remove just the sample products (keeps your data):**

In Admin → Products, filter and delete them. Sample SKUs all start with `AMS-`.

**Also delete:** `scripts/catalog.mjs` and the files in `public/products/` once
nothing references them.

---

## 7. Editing the policy pages

Each page has a yellow "Placeholder text" notice at the top until you edit it.

| Page | File |
| --- | --- |
| Shipping policy | `src/app/(shop)/shipping-policy/page.tsx` |
| Returns & exchange | `src/app/(shop)/returns-policy/page.tsx` |
| Privacy policy | `src/app/(shop)/privacy-policy/page.tsx` |
| Terms & conditions | `src/app/(shop)/terms/page.tsx` |
| Size guide | `src/app/(shop)/size-guide/page.tsx` |
| About / our story | `src/app/(shop)/about/page.tsx` |

**HOW:** open the file, edit the text between the tags, and delete the
`<PolicyNotice />` line once the wording is yours.

*WHY the notice: so nobody mistakes the default wording for AMSAH's actual
policy.*

---

## 8. Shipping charges

**WHERE:** `.env`

```env
NEXT_PUBLIC_SHIPPING_FLAT_RATE="250"      # charge per order, in rupees
NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD="5000" # free delivery at or above this
```

*WHY here: the same numbers drive the cart, the checkout, the free-delivery
progress bar, the homepage trust bar and the shipping policy page. Change them
in one place and everything follows.*

---

## 9. Payment methods

### Cash on Delivery — works now

Nothing to set up. Orders are created, stock is reduced, and the payment is
marked `Unpaid` until you mark it `Paid` in the admin after collecting cash.

### Bank Transfer — needs your bank details

**WHERE:** `.env`

```env
NEXT_PUBLIC_BANK_NAME="Meezan Bank"
NEXT_PUBLIC_BANK_ACCOUNT_TITLE="AMSAH Clothing Store"
NEXT_PUBLIC_BANK_ACCOUNT_NUMBER="0123456789"
NEXT_PUBLIC_BANK_IBAN="PK00MEZN0000000123456789"
```

Once set, Bank Transfer appears at checkout. The customer sees your details on
the confirmation page, and the order sits at "Awaiting verification" until you
confirm the transfer in **Admin → Orders**.

### JazzCash and Easypaisa — needs a merchant account

These are **not connected to a live service**. The code structure is in place
(`src/lib/payments.ts`) but they stay hidden at checkout until credentials exist.

**What you need to provide:**

| Provider | What to get | Where it goes |
| --- | --- | --- |
| JazzCash | Merchant ID, password, integrity salt | `JAZZCASH_*` in `.env` |
| Easypaisa | Store ID, hash key | `EASYPAISA_*` in `.env` |

**HOW to get them:** apply for a merchant account with JazzCash or Easypaisa
directly. They will give you sandbox credentials first, then live ones after
approval. Send those over and the integration can be completed and tested
against their sandbox.

*WHY it is not already done: writing code against invented API keys would
produce something that looks finished but fails the first time a real customer
tries to pay. A payment is only ever marked paid from a verified
server-to-server callback — never because the browser said so.*

---

## 10. Deploying to the internet

### Step 1 — put the code on GitHub

```bash
git add -A
git commit -m "My changes"
git push
```

### Step 2 — create a production database

Easiest options, both with free tiers:

- **[Neon](https://neon.tech)** — sign up, create a project, copy the connection
  string.
- **[Supabase](https://supabase.com)** — sign up, create a project, then
  Settings → Database → Connection string (URI).

Keep that string safe; it is your `DATABASE_URL`.

### Step 3 — deploy on Vercel (recommended for Next.js)

1. Go to <https://vercel.com> and sign in with GitHub.
2. **Add New → Project**, pick this repository, click **Import**.
3. Under **Environment Variables**, add every line from your `.env`:
   - `DATABASE_URL` — the production string from step 2
   - `AUTH_SECRET` — generate a **new** one, do not reuse your local one
   - `NEXT_PUBLIC_SITE_URL` — e.g. `https://amsah.vercel.app`
   - All the `NEXT_PUBLIC_*` business and shipping values
4. Click **Deploy**.

### Step 4 — set up the production database tables

**WHERE:** your own terminal.
**HOW:**

```bash
DATABASE_URL="your-production-connection-string" npx prisma migrate deploy
```

Then create your admin account:

```bash
DATABASE_URL="your-production-connection-string" \
SEED_ADMIN_EMAIL="you@amsah.pk" \
SEED_ADMIN_PASSWORD="a-strong-password" \
npm run db:seed
```

*WHY separately: migrations change the database structure, and running them by
hand means you decide exactly when that happens.*

**If you do not want the sample products in production**, add your real ones
through the admin and delete the samples (section 6).

### Alternative — Render

1. <https://render.com> → **New → Web Service**, connect the repository.
2. Build command: `npm install && npm run build`
3. Start command: `npm run start`
4. Add the same environment variables.
5. Render can also host the PostgreSQL database (**New → PostgreSQL**); use its
   *Internal Database URL* as `DATABASE_URL`.

### Step 5 — your own domain

In Vercel: **Project → Settings → Domains → Add**, enter `amsah.pk`, and follow
the DNS instructions they give you. HTTPS is issued automatically and free.

Then update `NEXT_PUBLIC_SITE_URL` to `https://amsah.pk` and redeploy, so that
sitemap and social-sharing links point at the right place.

### Step 6 — check it works

- Place a test Cash-on-Delivery order end to end.
- Sign in to `/admin` and confirm the order is there.
- Visit `/sitemap.xml` and `/robots.txt`.
- Open the site on a phone.

---

## 11. Things that still need a service connected

| Feature | What is needed | Effort |
| --- | --- | --- |
| **Order and password-reset emails** | A Resend account. Everything else is written — see below. | Two environment variables |
| **SMS / WhatsApp notifications** | A provider account (Twilio, or the WhatsApp Business API). Message templates and trigger points already exist; only the delivery adapter is missing. | Medium |
| **Image upload in the admin** | A file host — Cloudinary, UploadThing or AWS S3. | Medium |
| **JazzCash / Easypaisa** | Approved merchant account (section 9). | Medium |

None of these are pretending to work today. Where a feature is unavailable the
interface says so plainly.

### Turning on email

**WHERE:** `.env`
**WHAT:**

```env
RESEND_API_KEY="re_your_key_here"
NOTIFICATION_FROM_EMAIL="AMSAH <orders@amsah.pk>"
```

**HOW:**

1. Create a free account at <https://resend.com>.
2. Add your domain and follow their DNS instructions to verify it. (You can
   test with their sandbox sender first, but real customers need a verified
   domain or the mail lands in spam.)
3. Copy the API key into `RESEND_API_KEY`, put a verified sender address in
   `NOTIFICATION_FROM_EMAIL`, and restart the site.

*WHY that is all: the order confirmation, status update and password reset
messages are already written and already fire at the right moments. They report
"skipped" while no provider is set. Once these two variables exist they send,
and the password reset link stops being shown on screen.*

Check it worked at **Admin → Settings**, under "Customer notifications".

---

## 12. Troubleshooting

**"DATABASE_URL is not set"**
`.env` is missing or the line is blank. Copy `.env.example` to `.env` and fill it in.

**"AUTH_SECRET is missing or too short"**
It must be at least 32 characters. Generate one with the command in section 1.

**The site loads but has no styling**
An old server is still running from a previous build. Stop every running server
and start again with `npm run dev`.

**"Can't reach database server"**
Check that PostgreSQL is running, and that the host, port, username and password
in `DATABASE_URL` are correct. For hosted databases, make sure your IP is
allowed.

**Changes to `.env` do nothing**
Environment variables are read at startup. Stop the server (`Ctrl+C`) and start
it again. On Vercel or Render, redeploy.

**A product does not appear in the store**
Its status is probably `Draft`. Open it in the admin and set it to `Active`. It
also needs at least one size/colour row with stock above zero.

**"Too many sign-in attempts"**
Sign-in is throttled after 8 failed attempts for one email in 15 minutes. Wait
it out, or in development run `npm run db:clear-limits`.

**Checking everything still works after a change**

```bash
npm run typecheck   # type errors
npm run lint        # code problems
npm run build       # production build
```

Then, with the site running:

```bash
npm run qa          # drives a real browser through every journey
```
