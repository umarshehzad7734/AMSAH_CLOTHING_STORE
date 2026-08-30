import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getUserAddresses } from "@/server/account";
import { AddressList } from "@/components/account/address-list";

export const metadata: Metadata = {
  title: "Addresses",
  robots: { index: false, follow: false },
};

export default async function AddressesPage() {
  const user = await requireUser();
  const addresses = await getUserAddresses(user.id);

  return <AddressList addresses={addresses} />;
}
