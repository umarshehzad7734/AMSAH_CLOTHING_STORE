import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { PolicyNotice, Prose } from "@/components/layout/prose";
import { commerceConfig } from "@/config/site";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Shipping Policy",
  description: "How and when AMSAH delivers your order across Pakistan.",
  alternates: { canonical: "/shipping-policy" },
};

export default function ShippingPolicyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Customer care"
        title="Shipping policy"
        breadcrumbs={[{ label: "Shipping policy" }]}
      />
      <div className="container-amsah py-10 sm:py-14">
        <Prose>
          <PolicyNotice />

          <h2>Where we deliver</h2>
          <p>
            We deliver across Pakistan. If your address is outside our courier network we will
            contact you before dispatching your order.
          </p>

          <h2>Delivery charges</h2>
          <p>
            A flat delivery charge of <strong>{formatPrice(commerceConfig.shippingFlatRate)}</strong>{" "}
            applies to every order. Delivery is <strong>free</strong> on orders of{" "}
            {formatPrice(commerceConfig.freeShippingThreshold)} or more, calculated after any
            discount code has been applied.
          </p>
          <p>
            These figures are set in the store configuration, so the amount you see at checkout is
            always the amount you pay.
          </p>

          <h2>How long it takes</h2>
          <table>
            <thead>
              <tr>
                <th>Stage</th>
                <th>Typical time</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Order confirmation</td>
                <td>Within one working day</td>
              </tr>
              <tr>
                <td>Packing and dispatch</td>
                <td>1–2 working days</td>
              </tr>
              <tr>
                <td>Delivery after dispatch</td>
                <td>
                  {commerceConfig.estimatedDeliveryDays.min}–{commerceConfig.estimatedDeliveryDays.max}{" "}
                  working days
                </td>
              </tr>
            </tbody>
          </table>
          <p>
            Orders placed on a Sunday or a public holiday are processed on the next working day.
            Delivery can take longer during sale periods and around Eid.
          </p>

          <h2>Tracking your order</h2>
          <p>
            Once your order is dispatched we add a tracking number to it. You can see it at any time
            on the <Link href="/track-order">order tracking page</Link> using your order number and the
            email address you checked out with. Customers with an account can also see every order
            under <Link href="/account/orders">My orders</Link>.
          </p>

          <h2>Cash on delivery</h2>
          <p>
            Cash on delivery is available nationwide. Please have the exact order total ready — the
            courier may not carry change.
          </p>

          <h2>Failed deliveries</h2>
          <p>
            Our courier will normally attempt delivery more than once. If they cannot reach you, the
            parcel is returned to us and we will contact you to arrange redelivery. Repeated failed
            cash-on-delivery attempts may mean we ask for advance payment on future orders.
          </p>

          <h2>Questions</h2>
          <p>
            Get in touch through our <Link href="/contact">contact page</Link> and we will help.
          </p>
        </Prose>
      </div>
    </>
  );
}
