import type { Metadata } from "next";
import { Check, X } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { commerceConfig, isPlaceholder, siteConfig } from "@/config/site";
import { getPaymentOptions } from "@/lib/payments";
import { configuredChannels } from "@/lib/notifications";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

/**
 * A read-only view of what the store is configured with, and what still needs
 * real values. Everything here is driven by environment variables so secrets
 * are never editable through the browser.
 */
export default async function AdminSettingsPage() {
  await requireAdmin();
  const paymentOptions = getPaymentOptions();
  const notificationChannels = configuredChannels();
  const emailWorks = notificationChannels.includes("email");

  const contactRows = [
    { label: "WhatsApp number", value: siteConfig.contact.whatsapp, env: "NEXT_PUBLIC_WHATSAPP_NUMBER" },
    { label: "Business phone", value: siteConfig.contact.phone, env: "NEXT_PUBLIC_BUSINESS_PHONE" },
    { label: "Business email", value: siteConfig.contact.email, env: "NEXT_PUBLIC_BUSINESS_EMAIL" },
    { label: "Business address", value: siteConfig.contact.address, env: "NEXT_PUBLIC_BUSINESS_ADDRESS" },
  ];

  const socialRows = [
    { label: "Instagram", value: siteConfig.social.instagram, env: "NEXT_PUBLIC_INSTAGRAM_URL" },
    { label: "Facebook", value: siteConfig.social.facebook, env: "NEXT_PUBLIC_FACEBOOK_URL" },
    { label: "TikTok", value: siteConfig.social.tiktok, env: "NEXT_PUBLIC_TIKTOK_URL" },
  ];

  const bankRows = [
    { label: "Bank name", value: siteConfig.bank.name, env: "NEXT_PUBLIC_BANK_NAME" },
    { label: "Account title", value: siteConfig.bank.accountTitle, env: "NEXT_PUBLIC_BANK_ACCOUNT_TITLE" },
    { label: "Account number", value: siteConfig.bank.accountNumber, env: "NEXT_PUBLIC_BANK_ACCOUNT_NUMBER" },
    { label: "IBAN", value: siteConfig.bank.iban, env: "NEXT_PUBLIC_BANK_IBAN" },
  ];

  return (
    <>
      <AdminPageHeader
        title="Settings"
        description="Store configuration. These values come from environment variables, not the database."
      />

      <Alert tone="info" className="mb-6">
        To change any of these, edit the <code>.env</code> file (or your hosting provider&apos;s
        environment variables) and restart the app. Full instructions are in{" "}
        <code>docs/SETUP.md</code>.
      </Alert>

      <div className="grid gap-5 xl:grid-cols-2">
        <ConfigCard title="Contact details" rows={contactRows} />
        <ConfigCard title="Social media" rows={socialRows} />
        <ConfigCard title="Bank transfer details" rows={bankRows} />

        <Card>
          <CardHeader>
            <CardTitle>Shipping</CardTitle>
          </CardHeader>
          <CardBody>
            <dl className="space-y-3 text-[13.5px]">
              <Row label="Currency" value={commerceConfig.currency} env="NEXT_PUBLIC_CURRENCY" configured />
              <Row
                label="Flat delivery fee"
                value={formatPrice(commerceConfig.shippingFlatRate)}
                env="NEXT_PUBLIC_SHIPPING_FLAT_RATE"
                configured
              />
              <Row
                label="Free delivery over"
                value={formatPrice(commerceConfig.freeShippingThreshold)}
                env="NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD"
                configured
              />
              <Row
                label="Estimated delivery"
                value={`${commerceConfig.estimatedDeliveryDays.min}–${commerceConfig.estimatedDeliveryDays.max} working days`}
                env="src/config/site.ts"
                configured
              />
              <Row
                label="Max quantity per item"
                value={String(commerceConfig.maxQuantityPerItem)}
                env="src/config/site.ts"
                configured
              />
            </dl>
          </CardBody>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Payment methods</CardTitle>
          </CardHeader>
          <CardBody>
            <ul className="space-y-4">
              {paymentOptions.map((option) => (
                <li key={option.method} className="flex flex-wrap items-start gap-3">
                  <span className="mt-0.5 shrink-0">
                    {option.available ? (
                      <Badge tone="success">
                        <Check aria-hidden className="mr-1 h-3 w-3" />
                        Working
                      </Badge>
                    ) : (
                      <Badge tone="neutral">
                        <X aria-hidden className="mr-1 h-3 w-3" />
                        Not set up
                      </Badge>
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-medium text-espresso">{option.label}</p>
                    <p className="text-[13px] text-charcoal">{option.description}</p>
                    {!option.available && option.unavailableReason && (
                      <p className="mt-1 text-[12px] text-charcoal-light">{option.unavailableReason}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <Alert tone="warning" className="mt-5">
              JazzCash and Easypaisa have their integration points prepared but are{" "}
              <strong>not connected to a live service</strong>. They stay hidden at checkout until
              real merchant credentials are added, and no payment is ever confirmed without a
              verified server-side callback.
            </Alert>
          </CardBody>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Customer notifications</CardTitle>
          </CardHeader>
          <CardBody>
            <ul className="space-y-4">
              <li className="flex flex-wrap items-start gap-3">
                <span className="mt-0.5 shrink-0">
                  {emailWorks ? (
                    <Badge tone="success">
                      <Check aria-hidden className="mr-1 h-3 w-3" />
                      Sending
                    </Badge>
                  ) : (
                    <Badge tone="neutral">
                      <X aria-hidden className="mr-1 h-3 w-3" />
                      Not set up
                    </Badge>
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium text-espresso">Email</p>
                  <p className="text-[13px] text-charcoal">
                    Order confirmations, status updates and password reset links.
                  </p>
                  {!emailWorks && (
                    <p className="mt-1 text-[12px] text-charcoal-light">
                      Set <code>RESEND_API_KEY</code> and <code>NOTIFICATION_FROM_EMAIL</code> to
                      start sending. Until then password reset links are shown on screen instead.
                    </p>
                  )}
                </div>
              </li>

              <li className="flex flex-wrap items-start gap-3">
                <span className="mt-0.5 shrink-0">
                  <Badge tone="neutral">
                    <X aria-hidden className="mr-1 h-3 w-3" />
                    Not set up
                  </Badge>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium text-espresso">SMS and WhatsApp</p>
                  <p className="text-[13px] text-charcoal">
                    Same order updates, delivered to the customer&apos;s phone.
                  </p>
                  <p className="mt-1 text-[12px] text-charcoal-light">
                    Needs a provider account (Twilio, or the WhatsApp Business API). The message
                    templates and trigger points are already in place — only the delivery adapter is
                    missing.
                  </p>
                </div>
              </li>
            </ul>

            <Alert tone="info" className="mt-5">
              Nothing is sent while a channel is not set up. The store records what it would have
              sent rather than reporting a message that never went out.
            </Alert>
          </CardBody>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Also not connected yet</CardTitle>
          </CardHeader>
          <CardBody>
            <ul className="space-y-2 text-[13.5px] text-charcoal">
              <li>
                <strong className="text-espresso">Image uploads</strong> — product images are
                referenced by path from <code>public/products/</code>. Direct upload needs an image
                host such as Cloudinary or UploadThing.
              </li>
            </ul>
          </CardBody>
        </Card>
      </div>
    </>
  );
}

function ConfigCard({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: string; env: string }[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardBody>
        <dl className="space-y-3 text-[13.5px]">
          {rows.map((row) => (
            <Row key={row.env} {...row} configured={!isPlaceholder(row.value)} />
          ))}
        </dl>
      </CardBody>
    </Card>
  );
}

function Row({
  label,
  value,
  env,
  configured,
}: {
  label: string;
  value: string;
  env: string;
  configured: boolean;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-taupe pb-3 last:border-b-0 last:pb-0">
      <dt className="text-charcoal">
        {label}
        <span className="mt-0.5 block font-mono text-[11px] text-charcoal-light">{env}</span>
      </dt>
      <dd className="text-right">
        {configured ? (
          <span className="break-all text-espresso">{value}</span>
        ) : (
          <Badge tone="warning">Needs a real value</Badge>
        )}
      </dd>
    </div>
  );
}
