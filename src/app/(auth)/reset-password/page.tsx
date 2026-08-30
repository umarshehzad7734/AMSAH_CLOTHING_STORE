import type { Metadata } from "next";
import { AuthCard, AuthLink } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = {
  title: "Set a New Password",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <AuthCard title="Reset link needed" footer={<AuthLink href="/forgot-password">Request a new link</AuthLink>}>
        <Alert tone="danger">
          This page needs a valid reset link. Request a new one and try again.
        </Alert>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Set a new password" description="Choose a password you have not used before.">
      <ResetPasswordForm token={token} />
    </AuthCard>
  );
}
