import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { PolicyNotice, Prose } from "@/components/layout/prose";

export const metadata: Metadata = {
  title: "Returns & Exchange Policy",
  description: "How to exchange or return an AMSAH order.",
  alternates: { canonical: "/returns-policy" },
};

export default function ReturnsPolicyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Customer care"
        title="Returns & exchange"
        breadcrumbs={[{ label: "Returns & exchange" }]}
      />
      <div className="container-amsah py-10 sm:py-14">
        <Prose>
          <PolicyNotice />

          <h2>The short version</h2>
          <p>
            You have <strong>seven days</strong> from delivery to request an exchange on anything
            that is unworn, unwashed and still has its tags attached.
          </p>

          <h2>What we can exchange</h2>
          <ul>
            <li>Items in their original, unworn condition with tags attached</li>
            <li>Items in their original packaging</li>
            <li>Items requested within seven days of delivery</li>
          </ul>

          <h2>What we cannot exchange</h2>
          <ul>
            <li>Unstitched fabric that has been cut or stitched</li>
            <li>Items that have been worn, washed, altered or damaged after delivery</li>
            <li>Items bought during a final-sale promotion, where stated on the product</li>
            <li>Accessories and dupattas, for hygiene reasons, unless faulty</li>
          </ul>

          <h2>If something arrives damaged or incorrect</h2>
          <p>
            Contact us within 48 hours of delivery with your order number and a photograph. We will
            arrange a replacement or a full refund, including delivery charges, at no cost to you.
          </p>

          <h2>How to start an exchange</h2>
          <ol>
            <li>
              Get in touch through the <Link href="/contact">contact page</Link> with your order number
              and which item you want to exchange.
            </li>
            <li>We will confirm the exchange and tell you where to send the item.</li>
            <li>Send the item back in its original condition and packaging.</li>
            <li>
              Once it arrives and passes inspection, we dispatch the replacement or process your
              refund.
            </li>
          </ol>

          <h2>Refunds</h2>
          <p>
            Where a refund applies, it is processed within seven to ten working days of us receiving
            and inspecting the item. Refunds go back through the original payment method; for cash on
            delivery orders we arrange a bank transfer.
          </p>

          <h2>Return delivery costs</h2>
          <p>
            Return delivery is paid by the customer, unless the item was faulty, damaged in transit
            or not what you ordered — in which case we cover it.
          </p>
        </Prose>
      </div>
    </>
  );
}
