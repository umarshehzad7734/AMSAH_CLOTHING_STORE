import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

type Tile = {
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
};

/** The four top-level collections, as large clickable editorial tiles. */
export function CollectionTiles({ categories }: { categories: Tile[] }) {
  if (categories.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {categories.map((category, index) => (
        <Link
          key={category.slug}
          href={`/collections/${category.slug}`}
          className="group relative block overflow-hidden bg-ivory-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-espresso"
        >
          <div className="relative aspect-4/5 w-full">
            <Image
              src={category.imageUrl ?? "/banners/og-default.svg"}
              alt={`${category.name} collection — placeholder image`}
              fill
              sizes="(max-width: 640px) 50vw, 25vw"
              priority={index < 2}
              className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,0.61,0.36,1)] group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/55 to-transparent" />
          </div>

          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
            <h3 className="font-display text-[22px] text-ivory sm:text-[26px]">{category.name}</h3>
            <span className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-ivory/85">
              Shop now
              <ArrowRight
                aria-hidden
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
              />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
