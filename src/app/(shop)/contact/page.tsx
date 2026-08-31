import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ContactForm } from "@/components/layout/contact-form";
import { Card, CardBody } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { WhatsAppIcon } from "@/components/ui/social-icons";
import { isPlaceholder, siteConfig } from "@/config/site";
import { generalEnquiryMessage, telLink, whatsappLink } from "@/lib/contact-links";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with AMSAH Clothing Store about sizing, fabric, an order or anything else.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const whatsapp = whatsappLink(generalEnquiryMessage());
  const tel = telLink();
  const hasEmail = !isPlaceholder(siteConfig.contact.email);
  const hasAddress = !isPlaceholder(siteConfig.contact.address);
  const hasAnyChannel = !!whatsapp || !!tel || hasEmail || hasAddress;

  return (
    <>
      <PageHeader
        eyebrow="We are here to help"
        title="Contact us"
        description="Sizing, fabric, an existing order — ask us anything. We usually reply within one working day."
        breadcrumbs={[{ label: "Contact" }]}
      />

      <div className="container-amsah py-10 sm:py-14">
        <div className="grid gap-10 lg:grid-cols-[1fr_360px] lg:gap-16">
          <div>
            <h2 className="mb-5 text-[20px]">Send us a message</h2>
            <ContactForm />
            <p className="mt-4 text-[12px] text-charcoal-light">
              Messages are saved to the store dashboard. Automatic email replies are not connected
              yet, so we will reply using the details you give above.
            </p>
          </div>

          <aside>
            <h2 className="mb-5 text-[20px]">Other ways to reach us</h2>

            {!hasAnyChannel && (
              <Alert tone="info">
                Direct contact details will appear here once AMSAH&apos;s phone number, WhatsApp
                number and email address have been added to the site settings. The form on this page
                works in the meantime.
              </Alert>
            )}

            <div className="space-y-3">
              {whatsapp && (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex items-start gap-3 border border-taupe bg-white p-4 transition-colors hover:border-espresso"
                >
                  <WhatsAppIcon className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#25D366]" />
                  <span>
                    <span className="block text-[14px] font-medium text-espresso">WhatsApp</span>
                    <span className="block text-[13px] text-charcoal">
                      Quickest for sizing and stock questions
                    </span>
                  </span>
                </a>
              )}

              {tel && (
                <a
                  href={tel}
                  className="flex items-start gap-3 border border-taupe bg-white p-4 transition-colors hover:border-espresso"
                >
                  <Phone aria-hidden className="mt-0.5 h-4.5 w-4.5 shrink-0 text-charcoal" />
                  <span>
                    <span className="block text-[14px] font-medium text-espresso">Call us</span>
                    <span className="block text-[13px] text-charcoal">{siteConfig.contact.phone}</span>
                  </span>
                </a>
              )}

              {hasEmail && (
                <a
                  href={`mailto:${siteConfig.contact.email}`}
                  className="flex items-start gap-3 border border-taupe bg-white p-4 transition-colors hover:border-espresso"
                >
                  <Mail aria-hidden className="mt-0.5 h-4.5 w-4.5 shrink-0 text-charcoal" />
                  <span className="min-w-0">
                    <span className="block text-[14px] font-medium text-espresso">Email</span>
                    <span className="block break-all text-[13px] text-charcoal">
                      {siteConfig.contact.email}
                    </span>
                  </span>
                </a>
              )}

              {hasAddress && (
                <div className="flex items-start gap-3 border border-taupe bg-white p-4">
                  <MapPin aria-hidden className="mt-0.5 h-4.5 w-4.5 shrink-0 text-charcoal" />
                  <span>
                    <span className="block text-[14px] font-medium text-espresso">Visit us</span>
                    <span className="block text-[13px] text-charcoal">{siteConfig.contact.address}</span>
                  </span>
                </div>
              )}

              <Card>
                <CardBody className="flex items-start gap-3">
                  <Clock aria-hidden className="mt-0.5 h-4.5 w-4.5 shrink-0 text-charcoal" />
                  <span>
                    <span className="block text-[14px] font-medium text-espresso">Opening hours</span>
                    <span className="block text-[13px] text-charcoal">{siteConfig.contact.hours}</span>
                  </span>
                </CardBody>
              </Card>
            </div>

            <div className="mt-6 border border-taupe bg-white p-4">
              <h3 className="text-[13px] font-medium uppercase tracking-[0.1em] text-espresso">
                Looking for an order?
              </h3>
              <p className="mt-2 text-[13px] text-charcoal">
                You can check its status yourself on the{" "}
                <a href="/track-order" className="underline underline-offset-2">
                  order tracking page
                </a>{" "}
                using your order number and email.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
