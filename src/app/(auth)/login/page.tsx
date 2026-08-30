import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard, AuthLink } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your AMSAH account to track orders and manage your wishlist.",
  robots: { index: false, follow: true },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const user = await getCurrentUser();
  const { redirectTo } = await searchParams;

  if (user) redirect(user.role === "ADMIN" ? "/admin" : "/account");

  // Only same-origin paths are accepted as a post-login destination.
  const safeRedirect =
    redirectTo?.startsWith("/") && !redirectTo.startsWith("//") ? redirectTo : undefined;

  return (
    <AuthCard
      title="Welcome back"
      description="Sign in to check out faster, track your orders and keep your wishlist."
      footer={
        <>
          New to AMSAH?{" "}
          <AuthLink href={`/register${safeRedirect ? `?redirectTo=${encodeURIComponent(safeRedirect)}` : ""}`}>
            Create an account
          </AuthLink>
        </>
      }
    >
      <LoginForm redirectTo={safeRedirect} />
    </AuthCard>
  );
}
