import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { listCoupons } from "@/server/admin";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { CouponManager } from "@/components/admin/coupon-manager";

export const metadata: Metadata = { title: "Coupons" };
export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  await requireAdmin();
  const coupons = await listCoupons();

  return (
    <>
      <AdminPageHeader
        title="Coupons"
        description="Discount codes customers can enter at checkout. All rules are enforced on the server."
      />
      <CouponManager coupons={coupons} />
    </>
  );
}
