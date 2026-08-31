import "server-only";
import { cookies } from "next/headers";

/**
 * Records which orders were placed from this browser.
 *
 * The order confirmation page shows the customer's name, phone, email and full
 * delivery address. An order number alone should not be enough to see that —
 * URLs leak through shared devices, browser history and chat messages. So the
 * page is shown only to the customer who owns the order (signed in) or to the
 * browser that just placed it, which is what this cookie records.
 *
 * Anyone else is sent to order tracking, where the checkout email is required.
 */
const COOKIE = "amsah_recent_orders";
const MAX_TRACKED = 10;
const MAX_AGE = 60 * 60 * 24 * 7; // one week

function parse(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((entry) => entry.trim().toUpperCase())
    .filter((entry) => /^[A-Z0-9-]{4,40}$/.test(entry))
    .slice(0, MAX_TRACKED);
}

/**
 * Remembers an order number for this browser. Only callable from a Server
 * Action or Route Handler, since it writes a cookie.
 */
export async function rememberOrder(orderNumber: string) {
  const store = await cookies();
  const existing = parse(store.get(COOKIE)?.value);
  const next = [orderNumber.toUpperCase(), ...existing.filter((n) => n !== orderNumber.toUpperCase())]
    .slice(0, MAX_TRACKED);

  store.set(COOKIE, next.join(","), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

/** Whether this browser placed the given order. */
export async function browserPlacedOrder(orderNumber: string): Promise<boolean> {
  const store = await cookies();
  return parse(store.get(COOKIE)?.value).includes(orderNumber.trim().toUpperCase());
}
