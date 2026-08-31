import type { Metadata } from "next";
import Image from "next/image";
import { Leaf, Ruler, Scissors, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Section, SectionHeading } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Our Story",
  description:
    "AMSAH makes considered clothing for women, girls, boys and kids — chosen fabrics, careful cuts and honest pricing.",
  alternates: { canonical: "/about" },
};

const values = [
  {
    icon: Leaf,
    title: "Fabric first",
    body: "Every piece starts with the cloth. If it does not feel right in the hand, it does not go into a collection.",
  },
  {
    icon: Scissors,
    title: "Made in small runs",
    body: "We work with small workshops and keep production short, so each garment gets proper attention.",
  },
  {
    icon: Ruler,
    title: "Cut to be worn",
    body: "Room to move, sensible lengths and finishes that survive a wash. Clothes for real days.",
  },
  {
    icon: Users,
    title: "For the whole family",
    body: "Women, girls, boys and the little ones — the same standards across every collection.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About AMSAH"
        title="Quietly made, carefully finished"
        description={siteConfig.tagline}
        breadcrumbs={[{ label: "About" }]}
      />

      <div className="relative h-[38vh] min-h-[260px] w-full sm:h-[46vh]">
        <Image
          src="/banners/about-story.svg"
          alt="The AMSAH studio — placeholder image"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      </div>

      <Section tone="ivory">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow mb-3">Our story</p>
          <h2 className="text-[26px] sm:text-[32px]">Clothes that earn their place</h2>
          <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-charcoal">
            <p>
              AMSAH began with a simple frustration: it is surprisingly hard to find everyday
              clothing that is well cut, made from fabric you actually enjoy wearing, and priced
              honestly. So we started making it ourselves.
            </p>
            <p>
              We keep our collections deliberately small. Each season we choose a handful of fabrics,
              cut them into shapes we would wear ourselves, and check every garment before it is
              packed. Nothing is designed to be worn once.
            </p>
            <p>
              The same thinking runs through everything we make for children. Soft cottons, flat
              seams, generous sizing and colours that do not fade after three washes.
            </p>
          </div>
        </div>
      </Section>

      <Section tone="white">
        <SectionHeading eyebrow="What we care about" title="How we work" />
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(({ icon: Icon, title, body }) => (
            <div key={title}>
              <Icon aria-hidden className="h-5 w-5 text-gold" strokeWidth={1.5} />
              <h3 className="mt-4 font-sans text-[14px] font-medium uppercase tracking-[0.1em] text-espresso">
                {title}
              </h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-charcoal">{body}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section tone="ivory-deep">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="relative aspect-4/5 w-full max-w-md lg:max-w-none">
            <Image
              src="/banners/editorial-fabric.svg"
              alt="AMSAH fabric detail — placeholder image"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div>
            <p className="eyebrow mb-3">The detail</p>
            <h2 className="text-[26px] sm:text-[32px]">Where the time goes</h2>
            <div className="mt-5 space-y-4 text-[14.5px] leading-relaxed text-charcoal">
              <p>
                Most of the work happens before anything is stitched: choosing the base cloth,
                testing how a print sits on it, washing samples repeatedly to see what happens to the
                colour and the hand-feel.
              </p>
              <p>
                Handwork — chikankari, thread and sequin embroidery — is done by people, not
                machines, so no two pieces are ever quite identical. We think that is the point.
              </p>
            </div>
            <ButtonLink href="/shop" className="mt-7">
              Shop the collection
            </ButtonLink>
          </div>
        </div>
      </Section>

      <Section tone="espresso" className="text-center">
        <p className="eyebrow mb-3 text-ivory/60">Get in touch</p>
        <h2 className="text-[26px] text-ivory sm:text-[32px]">Questions about sizing or fabric?</h2>
        <p className="mx-auto mt-3 max-w-lg text-[14px] text-ivory/70">
          We would rather help you choose the right size than process a return. Message us and we
          will talk it through.
        </p>
        <ButtonLink
          href="/contact"
          className="mt-7 border-ivory bg-ivory text-espresso hover:bg-transparent hover:text-ivory"
        >
          Contact us
        </ButtonLink>
      </Section>
    </>
  );
}
