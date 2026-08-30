import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";

/** Full-bleed opening statement. Replace the banner images in public/banners. */
export function Hero() {
  return (
    <section className="relative isolate" aria-labelledby="hero-heading">
      <div className="relative h-[68vh] min-h-[440px] w-full sm:h-[76vh] lg:h-[82vh]">
        <Image
          src="/banners/hero-main.svg"
          alt="AMSAH autumn collection — placeholder banner"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        {/* Scrim keeps the headline readable whatever the photograph behind it. */}
        <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-espresso/45 to-espresso/15" />
        <div className="absolute inset-0 bg-gradient-to-r from-espresso/55 to-transparent lg:from-espresso/45" />

        <div className="container-amsah absolute inset-x-0 bottom-0 pb-12 sm:pb-16 lg:pb-20">
          <div className="max-w-xl">
            <p className="eyebrow text-ivory/85">New Season</p>
            <h1
              id="hero-heading"
              className="mt-3 font-display text-[38px] leading-[1.08] text-ivory sm:text-[52px] lg:text-[62px]"
            >
              Quietly considered clothing for every day
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ivory/85">
              Fabrics chosen for how they feel, cuts made to be worn again and again — for women, girls, boys and the little ones.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink href="/collections/new-arrivals" size="lg">
                Shop new in
              </ButtonLink>
              <ButtonLink
                href="/shop"
                size="lg"
                variant="outline"
                className="border-ivory text-ivory hover:bg-ivory hover:text-espresso"
              >
                Browse everything
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
