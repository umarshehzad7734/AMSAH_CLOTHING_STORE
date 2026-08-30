import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { AccountNav } from "@/components/account/account-nav";
import { getCurrentUser } from "@/lib/auth";

/** Every /account route requires a signed-in customer. */
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirectTo=/account");

  return (
    <>
      <PageHeader
        eyebrow="Your account"
        title={`Hello, ${user.name.split(" ")[0]}`}
        breadcrumbs={[{ label: "Account" }]}
      />
      <div className="container-amsah py-10 sm:py-12">
        <div className="grid gap-8 lg:grid-cols-[220px_1fr] lg:gap-12">
          <AccountNav isAdmin={user.role === "ADMIN"} />
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </>
  );
}
