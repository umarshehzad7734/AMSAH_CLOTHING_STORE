import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Half-image, half-copy promotional block. */
export function PromoSplit({
  image,
  imageAlt,
  eyebrow,
  title,
  body,
  href,
  cta,
  reverse = false,
  tone = "ivory",
}: {
  image: string;
  imageAlt: string;
  eyebrow: string;
  title: string;
  body: string;
  href: string;
  cta: string;
  reverse?: boolean;
  tone?: "ivory" | "white" | "espresso";
}) {
  const tones = {
    ivory: "bg-ivory-deep text-espresso",
    white: "bg-white text-espresso",
    espresso: "bg-espresso text-ivory",
  } as const;
  const isDark = tone === "espresso";

  return (
    <section className={cn("grid lg:grid-cols-2", tones[tone])}>
      <div className={cn("relative min-h-[300px] lg:min-h-[520px]", reverse && "lg:order-2")}>
        <Image src={image} alt={imageAlt} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
      </div>

      <div className="flex items-center justify-center px-6 py-14 sm:px-10 lg:px-16 lg:py-20">
        <div className="max-w-md">
          <p className={cn("eyebrow", isDark && "text-ivory/60")}>{eyebrow}</p>
          <h2 className={cn("mt-3 text-[28px] sm:text-[36px]", isDark && "text-ivory")}>{title}</h2>
          <p className={cn("mt-4 text-[14px] leading-relaxed", isDark ? "text-ivory/75" : "text-charcoal")}>
            {body}
          </p>
          <ButtonLink
            href={href}
            className={cn("mt-7", isDark && "border-ivory bg-ivory text-espresso hover:bg-transparent hover:text-ivory")}
          >
            {cta}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
