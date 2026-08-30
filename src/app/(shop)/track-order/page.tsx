import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { TrackOrderForm } from "@/components/checkout/track-order-form";

export const metadata: Metadata = {
  title: "Track Your Order",
  description:
    "Check the status of your AMSAH order using your order number and the email you checked out with.",
  alternates: { canonical: "/track-order" },
};

export default async function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order } = await searchParams;

  return (
    <>
      <PageHeader
        eyebrow="Order tracking"
        title="Track your order"
        description="Enter your order number and the email you used at checkout to see where your order is."
        breadcrumbs={[{ label: "Track order" }]}
      />
      <div className="container-amsah py-10 sm:py-14">
        <div className="mx-auto max-w-3xl">
          <TrackOrderForm defaultOrderNumber={order ?? ""} />
        </div>
      </div>
    </>
  );
}
