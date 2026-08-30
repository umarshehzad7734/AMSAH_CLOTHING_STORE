import Image from "next/image";
import { InstagramIcon } from "@/components/ui/social-icons";
import { isPlaceholder, siteConfig } from "@/config/site";

/**
 * Social strip. Real posts require an Instagram Basic Display / Graph API
 * connection; until one is configured this shows placeholder imagery and a
 * link only when a real profile URL has been set.
 */
export function InstagramStrip() {
  const url = siteConfig.social.instagram;
  const hasProfile = !isPlaceholder(url);

  const tiles = [
    "/products/meher-three-piece-lawn-suit-1.svg",
    "/products/areej-stitched-kurta-set-2.svg",
    "/products/hamza-kurta-shalwar-set-1.svg",
    "/products/amal-cotton-frock-3.svg",
    "/products/gulnaar-formal-suit-1.svg",
    "/products/nur-newborn-two-piece-2.svg",
  ];

  return (
    <section className="bg-ivory py-14 sm:py-20" aria-labelledby="social-heading">
      <div className="container-amsah">
        <div className="mb-8 flex flex-col items-center text-center">
          <p className="eyebrow mb-2.5">Follow along</p>
          <h2 id="social-heading" className="text-[26px] sm:text-[32px]">
            From the AMSAH studio
          </h2>
          {hasProfile ? (
            <a
              href={url}
              target="_blank"
              rel="noreferrer noopener"
              className="link-underline mt-3 inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.12em] text-espresso"
            >
              <InstagramIcon className="h-4 w-4" />
              Follow us on Instagram
            </a>
          ) : (
            <p className="mt-3 max-w-md text-[13px] text-charcoal-light">
              Social links appear here once the AMSAH profile URLs are added to the site settings.
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 px-1.5 sm:grid-cols-6">
        {tiles.map((src, index) => (
          <div key={src} className="relative aspect-square overflow-hidden bg-ivory-deep">
            <Image
              src={src}
              alt={`AMSAH social post ${index + 1} — placeholder image`}
              fill
              sizes="(max-width: 640px) 33vw, 16vw"
              className="object-cover transition-transform duration-700 hover:scale-105"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
