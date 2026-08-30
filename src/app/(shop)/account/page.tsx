import type { Metadata } from "next";
import Link from "next/link";
import { Heart, MapPin, Package, Truck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAccountSummary, getUserOrders, getUserProfile } from "@/server/account";
import { Card, CardBody } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { OrderStatusBadge } from "@/components/account/order-status-badge";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Account Overview",
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  const user = await requireUser();
  const [profile, summary, orders] = await Promise.all([
    getUserProfile(user.id),
    getAccountSummary(user.id),
    getUserOrders(user.id),
  ]);

  const recentOrders = orders.slice(0, 3);

  const tiles = [
    { icon: Package, label: "Total orders", value: summary.orderCount, href: "/account/orders" },
    { icon: Truck, label: "In progress", value: summary.activeOrders, href: "/account/orders" },
    { icon: Heart, label: "Wishlist", value: summary.wishlistCount, href: "/wishlist" },
    { icon: MapPin, label: "Addresses", value: summary.addressCount, href: "/account/addresses" },
  ];

  return (
    <div className="space-y-10">
      <section>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {tiles.map(({ icon: Icon, label, value, href }) => (
            <Link
              key={label}
              href={href}
              className="border border-taupe bg-white p-4 transition-colors hover:border-espresso"
            >
              <Icon aria-hidden className="h-4 w-4 text-charcoal-light" />
              <p className="mt-3 font-display text-[26px] leading-none text-espresso">{value}</p>
              <p className="mt-1.5 text-[12px] uppercase tracking-[0.1em] text-charcoal">{label}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[20px]">Recent orders</h2>
          {orders.length > 0 && (
            <Link href="/account/orders" className="text-[12px] uppercase tracking-[0.1em] text-espresso underline underline-offset-2">
              View all
            </Link>
          )}
        </div>

        {recentOrders.length === 0 ? (
          <Card>
            <CardBody className="py-10 text-center">
              <p className="text-[14px] text-charcoal">You have not placed an order yet.</p>
              <ButtonLink href="/shop" className="mt-5">
                Start shopping
              </ButtonLink>
            </CardBody>
          </Card>
        ) : (
          <ul className="space-y-3">
            {recentOrders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/account/orders/${order.orderNumber}`}
                  className="flex flex-wrap items-center justify-between gap-3 border border-taupe bg-white px-4 py-3.5 transition-colors hover:border-espresso"
                >
                  <div>
                    <p className="text-[14px] font-medium text-espresso">{order.orderNumber}</p>
                    <p className="mt-0.5 text-[12px] text-charcoal">
                      {formatDate(order.createdAt)} · {order.items.length} item
                      {order.items.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-[14px] font-medium text-espresso">{formatPrice(order.total)}</span>
                    <OrderStatusBadge status={order.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-[20px]">Your details</h2>
        <Card>
          <CardBody>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] uppercase tracking-[0.12em] text-charcoal-light">Name</dt>
                <dd className="mt-1 text-[14px] text-espresso">{profile?.name}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.12em] text-charcoal-light">Email</dt>
                <dd className="mt-1 text-[14px] text-espresso">{profile?.email}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.12em] text-charcoal-light">Phone</dt>
                <dd className="mt-1 text-[14px] text-espresso">{profile?.phone ?? "Not added"}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.12em] text-charcoal-light">Member since</dt>
                <dd className="mt-1 text-[14px] text-espresso">
                  {profile ? formatDate(profile.createdAt) : "—"}
                </dd>
              </div>
            </dl>
            <ButtonLink href="/account/settings" variant="outline" size="sm" className="mt-5">
              Edit details
            </ButtonLink>
          </CardBody>
        </Card>
      </section>
    </div>
  );
}
