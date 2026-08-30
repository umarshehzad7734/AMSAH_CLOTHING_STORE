import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { PageHeader } from "@/components/layout/page-header";
import { getCurrentUser } from "@/lib/auth";
import { getCart } from "@/server/cart";
import { getUserAddresses, getUserProfile } from "@/server/account";
import { getBankTransferDetails, getPaymentOptions } from "@/lib/payments";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const [user, cart] = await Promise.all([getCurrentUser(), getCart()]);

  // Nothing to check out — send the customer back to their bag.
  if (cart.lines.length === 0) redirect("/cart");

  const [addresses, profile] = user
    ? await Promise.all([getUserAddresses(user.id), getUserProfile(user.id)])
    : [[], null];

  return (
    <>
      <PageHeader
        title="Checkout"
        description="Delivery across Pakistan. All prices in Pakistani Rupees."
        breadcrumbs={[{ label: "Bag", href: "/cart" }, { label: "Checkout" }]}
      />
      <div className="container-amsah py-10 sm:py-12">
        <CheckoutForm
          paymentOptions={getPaymentOptions()}
          savedAddresses={addresses}
          customer={profile ? { name: profile.name, email: profile.email, phone: profile.phone } : null}
          bankDetails={getBankTransferDetails()}
        />
      </div>
    </>
  );
}
