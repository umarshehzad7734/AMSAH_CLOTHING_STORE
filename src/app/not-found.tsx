import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/layout/logo";
import { mainNav } from "@/config/navigation";

export const metadata: Metadata = {
  title: "Page Not Found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <header className="border-b border-taupe bg-white">
        <div className="container-amsah flex h-16 items-center">
          <Logo />
        </div>
      </header>

      <main className="container-amsah flex flex-1 flex-col items-center justify-center py-20 text-center">
        <p className="eyebrow mb-3">404</p>
        <h1 className="text-[34px] sm:text-[44px]">This page has moved on</h1>
        <p className="mt-3 max-w-md text-[14px] text-charcoal">
          The page you were looking for is not here. It may have been renamed, or the link might be
          out of date.
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/">Back to home</ButtonLink>
          <ButtonLink href="/shop" variant="outline">
            Browse the collection
          </ButtonLink>
        </div>

        <nav aria-label="Collections" className="mt-12">
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-6 items-center py-1 text-[12px] uppercase tracking-[0.12em] text-charcoal transition-colors hover:text-espresso"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
    </div>
  );
}
