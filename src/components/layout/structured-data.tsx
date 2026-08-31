import { isPlaceholder, siteConfig } from "@/config/site";

/**
 * Organisation and website JSON-LD for the homepage.
 *
 * Only genuinely configured details are included — an invented phone number or
 * social profile in structured data would be worse than none at all.
 */
export function OrganizationJsonLd() {
  const sameAs = [
    siteConfig.social.instagram,
    siteConfig.social.facebook,
    siteConfig.social.tiktok,
  ].filter((url) => !isPlaceholder(url));

  const organization: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    name: siteConfig.fullName,
    alternateName: siteConfig.name,
    url: siteConfig.url,
    logo: `${siteConfig.url}/brand/amsah-logo.svg`,
    image: `${siteConfig.url}/banners/og-default.svg`,
    description: siteConfig.description,
    ...(sameAs.length > 0 && { sameAs }),
  };

  if (!isPlaceholder(siteConfig.contact.phone) || !isPlaceholder(siteConfig.contact.email)) {
    organization.contactPoint = {
      "@type": "ContactPoint",
      contactType: "customer service",
      areaServed: "PK",
      availableLanguage: ["en", "ur"],
      ...(!isPlaceholder(siteConfig.contact.phone) && { telephone: siteConfig.contact.phone }),
      ...(!isPlaceholder(siteConfig.contact.email) && { email: siteConfig.contact.email }),
    };
  }

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.fullName,
    url: siteConfig.url,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteConfig.url}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(website) }}
      />
    </>
  );
}

/** Breadcrumb JSON-LD, used on collection and product pages. */
export function BreadcrumbJsonLd({ items }: { items: { name: string; url: string }[] }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${siteConfig.url}${item.url}`,
    })),
  };

  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
  );
}
