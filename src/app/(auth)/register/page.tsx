import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard, AuthLink } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/register-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create an AMSAH account to check out faster and track your orders.",
  robots: { index: false, follow: true },
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/account");

  const { redirectTo } = await searchParams;
  const safeRedirect =
    redirectTo?.startsWith("/") && !redirectTo.startsWith("//") ? redirectTo : undefined;

  return (
    <AuthCard
      title="Create your account"
      description="It takes a moment, and makes checkout and order tracking much easier."
      footer={
        <>
          Already have an account?{" "}
          <AuthLink href={`/login${safeRedirect ? `?redirectTo=${encodeURIComponent(safeRedirect)}` : ""}`}>
            Sign in
          </AuthLink>
        </>
      }
    >
      <RegisterForm redirectTo={safeRedirect} />
    </AuthCard>
  );
}
