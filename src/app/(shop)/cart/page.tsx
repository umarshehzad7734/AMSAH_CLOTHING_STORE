import type { Metadata } from "next";
import { CartTable } from "@/components/cart/cart-table";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "Your Bag",
  description: "Review the items in your AMSAH shopping bag before checking out.",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <>
      <PageHeader title="Your bag" breadcrumbs={[{ label: "Bag" }]} />
      <div className="container-amsah py-10 sm:py-14">
        <CartTable />
      </div>
    </>
  );
}
