import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { PolicyNotice, Prose } from "@/components/layout/prose";
import { commerceConfig, siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "The terms that apply when you shop with AMSAH Clothing Store.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <>
      <PageHeader eyebrow="Legal" title="Terms & conditions" breadcrumbs={[{ label: "Terms" }]} />
      <div className="container-amsah py-10 sm:py-14">
        <Prose>
          <PolicyNotice />

          <h2>About these terms</h2>
          <p>
            These terms apply whenever you browse or buy from {siteConfig.fullName}. By placing an
            order you accept them.
          </p>

          <h2>Products and pricing</h2>
          <ul>
            <li>
              All prices are in Pakistani Rupees ({commerceConfig.currency}) and include applicable
              taxes.
            </li>
            <li>
              We photograph our products as accurately as we can, but colours can look different on
              different screens.
            </li>
            <li>
              Fabric, print placement and handwork vary slightly between pieces. That is a property
              of the craft, not a fault.
            </li>
            <li>
              We may change prices at any time. The price that applies to your order is the one shown
              when you place it.
            </li>
          </ul>

          <h2>Orders</h2>
          <ul>
            <li>An order is an offer to buy. It is accepted once we confirm it.</li>
            <li>
              We may decline or cancel an order if an item is out of stock, a price was listed
              incorrectly, or we suspect fraud. If you have already paid, we refund you in full.
            </li>
            <li>
              Stock is checked and reserved when your order is placed, not when an item is added to
              your bag.
            </li>
          </ul>

          <h2>Payment</h2>
          <ul>
            <li>Cash on delivery is available across Pakistan.</li>
            <li>
              Where bank transfer is offered, your order is confirmed once we verify the transfer.
            </li>
            <li>Online payment methods are enabled only once they are fully set up.</li>
          </ul>

          <h2>Delivery, returns and exchange</h2>
          <p>
            See our <Link href="/shipping-policy">shipping policy</Link> and{" "}
            <Link href="/returns-policy">returns and exchange policy</Link>, which form part of these
            terms.
          </p>

          <h2>Your account</h2>
          <ul>
            <li>Keep your password private; you are responsible for activity on your account.</li>
            <li>Give accurate contact and delivery details — we deliver to what you provide.</li>
            <li>
              We may suspend an account that is used fraudulently or abusively. Order history is
              retained where the law requires it.
            </li>
          </ul>

          <h2>Discount codes</h2>
          <ul>
            <li>One discount code per order, unless we say otherwise.</li>
            <li>Codes have no cash value and cannot be exchanged for cash.</li>
            <li>We may withdraw a code at any time, including for misuse.</li>
          </ul>

          <h2>Intellectual property</h2>
          <p>
            The AMSAH name, logo, designs, photographs and site content belong to{" "}
            {siteConfig.fullName} and may not be reproduced without written permission.
          </p>

          <h2>Liability</h2>
          <p>
            We are responsible for delivering the products you ordered in the condition described.
            We are not liable for indirect losses. Nothing here removes rights you have under
            Pakistani consumer law.
          </p>

          <h2>Changes</h2>
          <p>
            We may update these terms. The version in force is the one published here when you place
            your order.
          </p>
        </Prose>
      </div>
    </>
  );
}
