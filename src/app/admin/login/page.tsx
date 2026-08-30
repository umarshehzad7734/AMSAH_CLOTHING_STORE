import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { Alert } from "@/components/ui/alert";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Admin Sign In",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const user = await getCurrentUser();
  if (user?.role === "ADMIN") redirect("/admin");
  if (user) redirect("/");

  const { redirectTo } = await searchParams;
  const safeRedirect =
    redirectTo?.startsWith("/admin") && !redirectTo.startsWith("//") ? redirectTo : "/admin";

  return (
    <div className="flex min-h-screen items-center justify-center bg-espresso px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-7 text-center">
          <Image
            src="/brand/amsah-logo-light.svg"
            alt="AMSAH"
            width={320}
            height={84}
            priority
            className="mx-auto h-9 w-auto"
          />
          <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-ivory/55">
            Administrator access
          </p>
        </div>

        <div className="border border-taupe bg-white p-6 sm:p-8">
          <h1 className="text-[24px]">Sign in</h1>
          <p className="mt-2 text-[13.5px] text-charcoal">
            This area is for AMSAH staff. Customer accounts cannot access it.
          </p>

          <div className="mt-6">
            <LoginForm redirectTo={safeRedirect} />
          </div>

          <Alert tone="info" className="mt-6">
            Signing in with a customer account will take you to the storefront, not here.
          </Alert>
        </div>

        <p className="mt-6 text-center text-[12px] text-ivory/55">
          <Link href="/" className="underline underline-offset-2 hover:text-ivory">
            Back to the store
          </Link>
        </p>
      </div>
    </div>
  );
}
