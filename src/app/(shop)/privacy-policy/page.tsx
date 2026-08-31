import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { PolicyNotice, Prose } from "@/components/layout/prose";
import { isPlaceholder, siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How AMSAH Clothing Store collects, uses and protects your personal information.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  const hasEmail = !isPlaceholder(siteConfig.contact.email);

  return (
    <>
      <PageHeader eyebrow="Legal" title="Privacy policy" breadcrumbs={[{ label: "Privacy policy" }]} />
      <div className="container-amsah py-10 sm:py-14">
        <Prose>
          <PolicyNotice />

          <h2>What we collect</h2>
          <p>When you shop with us or create an account, we collect:</p>
          <ul>
            <li>Your name, email address and phone number</li>
            <li>Your delivery address</li>
            <li>Your order history and the contents of your bag and wishlist</li>
            <li>A password, stored only as a one-way cryptographic hash — never in readable form</li>
          </ul>
          <p>
            We do not store card numbers. Where an online payment provider is used, payment details
            are handled by that provider and never reach our servers.
          </p>

          <h2>Why we collect it</h2>
          <ul>
            <li>To process, pack and deliver your orders</li>
            <li>To let you track an order and see your order history</li>
            <li>To answer your questions when you contact us</li>
            <li>To send you the newsletter, if you have asked for it</li>
            <li>To detect and prevent fraudulent orders</li>
          </ul>

          <h2>Who we share it with</h2>
          <p>We share the minimum necessary with:</p>
          <ul>
            <li>Our delivery courier, so they can reach you</li>
            <li>Our payment provider, when you pay online</li>
            <li>Our hosting provider, which stores the site&apos;s data</li>
          </ul>
          <p>We never sell your personal information.</p>

          <h2>Cookies</h2>
          <p>We use a small number of cookies, all of them functional:</p>
          <ul>
            <li>
              <strong>Session cookie</strong> — keeps you signed in. It is set with the HttpOnly flag
              so it cannot be read by JavaScript.
            </li>
            <li>
              <strong>Guest cookie</strong> — lets you keep a shopping bag without an account. When
              you sign in, that bag is merged into your account and the cookie is cleared.
            </li>
          </ul>
          <p>We do not use advertising or cross-site tracking cookies.</p>

          <h2>Your rights</h2>
          <p>You can ask us at any time to:</p>
          <ul>
            <li>Tell you what personal information we hold about you</li>
            <li>Correct anything that is wrong</li>
            <li>Delete your account and personal information</li>
            <li>Stop sending you marketing email</li>
          </ul>
          <p>
            You can edit your own details under <Link href="/account/settings">Account settings</Link>, and
            unsubscribe from any newsletter email.
          </p>

          <h2>Keeping your data safe</h2>
          <p>
            Passwords are hashed with bcrypt. Sessions use signed, HttpOnly cookies. All prices,
            discounts and stock levels are verified on our server rather than trusted from your
            browser. Traffic to the site is encrypted over HTTPS.
          </p>

          <h2>Contact</h2>
          <p>
            {hasEmail ? (
              <>
                For any privacy question, email{" "}
                <a href={`mailto:${siteConfig.contact.email}`}>{siteConfig.contact.email}</a>.
              </>
            ) : (
              <>
                For any privacy question, get in touch through our{" "}
                <Link href="/contact">contact page</Link>.
              </>
            )}
          </p>
        </Prose>
      </div>
    </>
  );
}
