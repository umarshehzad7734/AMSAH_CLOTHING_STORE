import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { ToastProvider } from "@/components/ui/toast";

/** Focused, distraction-free shell for sign in / register / password reset. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col bg-ivory">
        <header className="border-b border-taupe bg-white">
          <div className="container-amsah flex h-16 items-center justify-between">
            <Logo priority />
            <Link
              href="/shop"
              className="inline-flex min-h-6 items-center text-[12px] font-medium uppercase tracking-[0.12em] text-charcoal transition-colors hover:text-espresso"
            >
              Continue shopping
            </Link>
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-12 sm:py-16">
          <div className="w-full max-w-md">{children}</div>
        </main>

        <footer className="border-t border-taupe py-5">
          <div className="container-amsah flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[12px] text-charcoal-light">
            {[
              { href: "/privacy-policy", label: "Privacy" },
              { href: "/terms", label: "Terms" },
              { href: "/contact", label: "Contact" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-6 items-center py-1 hover:text-espresso"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </footer>
      </div>
    </ToastProvider>
  );
}
