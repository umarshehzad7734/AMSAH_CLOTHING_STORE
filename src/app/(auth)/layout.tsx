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
              className="text-[12px] font-medium uppercase tracking-[0.12em] text-charcoal transition-colors hover:text-espresso"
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
            <Link href="/privacy-policy" className="hover:text-espresso">Privacy</Link>
            <Link href="/terms" className="hover:text-espresso">Terms</Link>
            <Link href="/contact" className="hover:text-espresso">Contact</Link>
          </div>
        </footer>
      </div>
    </ToastProvider>
  );
}
