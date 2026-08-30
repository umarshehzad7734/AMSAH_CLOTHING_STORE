import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getUserProfile } from "@/server/account";
import { PasswordForm, ProfileForm } from "@/components/account/profile-forms";

export const metadata: Metadata = {
  title: "Account Settings",
  robots: { index: false, follow: false },
};

export default async function SettingsPage() {
  const user = await requireUser();
  const profile = await getUserProfile(user.id);
  if (!profile) notFound();

  return (
    <div className="space-y-6">
      <h2 className="text-[20px]">Settings</h2>
      <ProfileForm name={profile.name} email={profile.email} phone={profile.phone} />
      <PasswordForm />
    </div>
  );
}
