import type { Metadata } from "next";
import { Hero } from "@/components/home/hero";
import { CollectionTiles } from "@/components/home/collection-tiles";
import { PromoSplit } from "@/components/home/promo-split";
import { TrustBar } from "@/components/home/trust-bar";
import { InstagramStrip } from "@/components/home/instagram-strip";
import { ProductCarousel } from "@/components/product/product-carousel";
import { ProductGrid } from "@/components/product/product-grid";
import { Section, SectionHeading } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { getCategoryTree } from "@/server/categories";
import {
  getBestSellers,
  getFeaturedProducts,
  getNewArrivals,
  getProductsByCategorySlug,
  getSaleProducts,
} from "@/server/products";
import { siteConfig } from "@/config/site";
import { OrganizationJsonLd } from "@/components/layout/structured-data";

export const metadata: Metadata = {
  title: `${siteConfig.fullName} — Women, Girls, Boys & Kids`,
  description: siteConfig.description,
  alternates: { canonical: "/" },
};

export const revalidate = 300;

export default async function HomePage() {
  const [categories, featured, newArrivals, bestSellers, saleItems, womenPicks, kidsPicks] =
    await Promise.all([
      getCategoryTree(),
      getFeaturedProducts(8),
      getNewArrivals(8),
      getBestSellers(8),
      getSaleProducts(8),
      getProductsByCategorySlug("women", 4),
      getProductsByCategorySlug("kids", 4),
    ]);

  return (
    <>
      <OrganizationJsonLd />
      <Hero />
      <TrustBar />

      <Section tone="ivory">
        <SectionHeading
          eyebrow="Shop by category"
          title="Four collections, one wardrobe"
          description="Everything AMSAH makes, organised by who it is for."
        />
        <CollectionTiles categories={categories} />
      </Section>

      {newArrivals.length > 0 && (
        <Section tone="white">
          <SectionHeading
            eyebrow="Just landed"
            title="New arrivals"
            href="/collections/new-arrivals"
            align="left"
          />
          <ProductCarousel products={newArrivals} />
        </Section>
      )}

      <PromoSplit
        image="/banners/promo-unstitched.svg"
        imageAlt="Unstitched suits — placeholder banner"
        eyebrow="The unstitched edit"
        title="Fabric, cut the way you like it"
        body="Three piece and two piece suits in lawn, khaddar and jacquard — ready for your own tailor and your own fit."
        href="/collections/women?subcategory=unstitched"
        cta="Shop unstitched"
      />

      {featured.length > 0 && (
        <Section tone="ivory">
          <SectionHeading
            eyebrow="Handpicked"
            title="Featured this season"
            description="A short edit of the pieces we keep coming back to."
          />
          <ProductGrid products={featured} />
          <div className="mt-12 flex justify-center">
            <ButtonLink href="/shop" variant="outline" size="lg">
              View all products
            </ButtonLink>
          </div>
        </Section>
      )}

      {womenPicks.length > 0 && (
        <Section tone="white">
          <SectionHeading
            eyebrow="For her"
            title="Women's collection"
            href="/collections/women"
            align="left"
          />
          <ProductGrid products={womenPicks} />
        </Section>
      )}

      <PromoSplit
        image="/banners/promo-sale.svg"
        imageAlt="Season sale — placeholder banner"
        eyebrow="Season sale"
        title="Up to 40% off selected pieces"
        body="A curated markdown across women's, girls', boys' and kids' — while stock lasts."
        href="/collections/sale"
        cta="Shop the sale"
        tone="espresso"
        reverse
      />

      {bestSellers.length > 0 && (
        <Section tone="ivory">
          <SectionHeading
            eyebrow="Customer favourites"
            title="Best sellers"
            href="/collections/best-sellers"
            align="left"
          />
          <ProductCarousel products={bestSellers} />
        </Section>
      )}

      {kidsPicks.length > 0 && (
        <Section tone="white">
          <SectionHeading
            eyebrow="For the little ones"
            title="Kids & baby"
            href="/collections/kids"
            align="left"
          />
          <ProductGrid products={kidsPicks} />
        </Section>
      )}

      <PromoSplit
        image="/banners/editorial-craft.svg"
        imageAlt="AMSAH craft — placeholder editorial banner"
        eyebrow="Our craft"
        title="Made slowly, made to last"
        body="Every AMSAH piece starts with the fabric. We work with small workshops, keep runs short, and check each garment before it is packed."
        href="/about"
        cta="Read our story"
      />

      {saleItems.length > 0 && (
        <Section tone="ivory">
          <SectionHeading
            eyebrow="Last chance"
            title="On sale now"
            href="/collections/sale"
            align="left"
          />
          <ProductCarousel products={saleItems} />
        </Section>
      )}

      <InstagramStrip />
    </>
  );
}
