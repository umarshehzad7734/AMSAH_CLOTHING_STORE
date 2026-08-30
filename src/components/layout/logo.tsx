import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";

/**
 * Renders the AMSAH logo file. This is an image, never text, so replacing
 * `public/brand/amsah-logo.svg` with the real logo updates the whole site.
 */
export function Logo({
  variant = "dark",
  className,
  priority = false,
}: {
  variant?: "dark" | "light";
  className?: string;
  priority?: boolean;
}) {
  return (
    <Link
      href="/"
      aria-label={`${siteConfig.fullName} — home`}
      className="inline-flex shrink-0 items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
    >
      <Image
        src={variant === "light" ? "/brand/amsah-logo-light.svg" : "/brand/amsah-logo.svg"}
        alt={siteConfig.fullName}
        width={320}
        height={84}
        priority={priority}
        className={cn("h-9 w-auto sm:h-10", className)}
      />
    </Link>
  );
}
