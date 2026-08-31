import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { FacebookIcon, InstagramIcon, TikTokIcon } from "@/components/ui/social-icons";
import { Logo } from "@/components/layout/logo";
import { NewsletterForm } from "@/components/layout/newsletter-form";
import { footerNav } from "@/config/navigation";
import { isPlaceholder, siteConfig } from "@/config/site";

const socialLinks = [
  { key: "instagram", label: "Instagram", icon: InstagramIcon, url: siteConfig.social.instagram },
  { key: "facebook", label: "Facebook", icon: FacebookIcon, url: siteConfig.social.facebook },
  { key: "tiktok", label: "TikTok", icon: TikTokIcon, url: siteConfig.social.tiktok },
];

export function Footer() {
  const activeSocial = socialLinks.filter((link) => !isPlaceholder(link.url));
  const hasPhone = !isPlaceholder(siteConfig.contact.phone);
  const hasEmail = !isPlaceholder(siteConfig.contact.email);
  const hasAddress = !isPlaceholder(siteConfig.contact.address);

  return (
    <footer className="mt-auto bg-espresso text-ivory">
      {/* Newsletter */}
      <div className="border-b border-ivory/12">
        <div className="container-amsah grid gap-6 py-12 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <h2 className="font-display text-[26px] text-ivory sm:text-[30px]">
              Be first to know
            </h2>
            <p className="mt-2 max-w-md text-[14px] text-ivory/70">
              New arrivals, restocks and private sale invitations. No more than a couple of emails a month.
            </p>
          </div>
          <NewsletterForm />
        </div>
      </div>

      {/* Link columns */}
      <div className="container-amsah grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-1">
          <Logo variant="light" />
          <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-ivory/65">
            {siteConfig.tagline}
          </p>

          {activeSocial.length > 0 && (
            <ul className="mt-5 flex gap-3">
              {activeSocial.map(({ key, label, icon: Icon, url }) => (
                <li key={key}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={`AMSAH on ${label}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-ivory/25 text-ivory transition-colors hover:border-ivory hover:bg-ivory hover:text-espresso"
                  >
                    <Icon aria-hidden className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <FooterColumn title="Shop" links={footerNav.shop} />
        <FooterColumn title="Help" links={footerNav.help} />
        <FooterColumn title="About" links={footerNav.about} />

        <div>
          <h3 className="mb-4 font-sans text-[11px] font-medium uppercase tracking-[0.16em] text-ivory/55">
            Get in touch
          </h3>
          <ul className="space-y-2.5 text-[13px] text-ivory/75">
            {hasPhone && (
              <li>
                <a
                  href={`tel:${siteConfig.contact.phone.replace(/\s/g, "")}`}
                  className="flex min-h-6 items-start gap-2.5 py-0.5 transition-colors hover:text-ivory"
                >
                  <Phone aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {siteConfig.contact.phone}
                </a>
              </li>
            )}
            {hasEmail && (
              <li>
                <a
                  href={`mailto:${siteConfig.contact.email}`}
                  className="flex min-h-6 items-start gap-2.5 py-0.5 transition-colors hover:text-ivory"
                >
                  <Mail aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {siteConfig.contact.email}
                </a>
              </li>
            )}
            {hasAddress && (
              <li className="flex items-start gap-2.5">
                <MapPin aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {siteConfig.contact.address}
              </li>
            )}
            <li className="pt-1 text-ivory/55">{siteConfig.contact.hours}</li>
            {!hasPhone && !hasEmail && (
              <li className="text-ivory/55">
                Contact details will appear here once they are added to the site settings.
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-ivory/12">
        <div className="container-amsah flex flex-col items-center justify-between gap-3 py-5 text-[12px] text-ivory/55 sm:flex-row">
          <p>© {new Date().getFullYear()} {siteConfig.fullName}. All rights reserved.</p>
          <p className="flex flex-wrap items-center justify-center gap-x-4">
            {[
              { href: "/privacy-policy", label: "Privacy" },
              { href: "/terms", label: "Terms" },
              { href: "/shipping-policy", label: "Shipping" },
              { href: "/returns-policy", label: "Returns" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-6 items-center py-1 transition-colors hover:text-ivory"
              >
                {link.label}
              </Link>
            ))}
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div>
      <h3 className="mb-4 font-sans text-[11px] font-medium uppercase tracking-[0.16em] text-ivory/55">
        {title}
      </h3>
      <ul className="space-y-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="inline-flex min-h-6 items-center py-0.5 text-[13px] text-ivory/75 transition-colors hover:text-ivory"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
