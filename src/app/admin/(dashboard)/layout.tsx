import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { AdminShell } from "@/components/admin/admin-shell";
import { ToastProvider } from "@/components/ui/toast";
import { getCurrentUser } from "@/lib/auth";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});
const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | AMSAH Admin" },
  robots: { index: false, follow: false },
};

/**
 * Admin shell. The edge proxy already redirects signed-out visitors; this
 * re-checks the role against the database, which is the real guard.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  if (!user) redirect("/admin/login");
  if (user.role !== "ADMIN") redirect("/");

  return (
    <div className={`${cormorant.variable} ${jost.variable}`}>
      <ToastProvider>
        <AdminShell adminName={user.name}>{children}</AdminShell>
      </ToastProvider>
    </div>
  );
}
