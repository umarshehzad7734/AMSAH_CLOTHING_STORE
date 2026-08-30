"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { addressSchema, fieldErrors } from "@/lib/validation";
import { echoValues, type FormState } from "@/lib/form-state";

function readAddressForm(formData: FormData) {
  return {
    label: (formData.get("label") as string) || "Home",
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    line1: formData.get("line1"),
    line2: formData.get("line2") ?? "",
    city: formData.get("city"),
    province: formData.get("province"),
    postalCode: formData.get("postalCode") ?? "",
    isDefault: formData.get("isDefault") === "on" || formData.get("isDefault") === "true",
  };
}

export async function saveAddressAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in again." };

  const parsed = addressSchema.safeParse(readAddressForm(formData));
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error), values: echoValues(formData) };
  }

  const addressId = formData.get("addressId") as string | null;
  const data = {
    label: parsed.data.label,
    fullName: parsed.data.fullName,
    phone: parsed.data.phone,
    line1: parsed.data.line1,
    line2: parsed.data.line2 || null,
    city: parsed.data.city,
    province: parsed.data.province,
    postalCode: parsed.data.postalCode || null,
    isDefault: parsed.data.isDefault,
  };

  if (addressId) {
    // Confirm the address belongs to the signed-in customer before updating.
    const existing = await prisma.address.findFirst({
      where: { id: addressId, userId: user.id },
      select: { id: true },
    });
    if (!existing) return { ok: false, message: "That address could not be found." };

    await prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
      }
      await tx.address.update({ where: { id: addressId }, data });
    });
  } else {
    await prisma.$transaction(async (tx) => {
      const count = await tx.address.count({ where: { userId: user.id } });
      if (data.isDefault || count === 0) {
        await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
      }
      await tx.address.create({
        data: { ...data, userId: user.id, isDefault: data.isDefault || count === 0 },
      });
    });
  }

  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
  return { ok: true, message: addressId ? "Address updated." : "Address saved." };
}

export async function deleteAddressAction(addressId: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false };

  const deleted = await prisma.address.deleteMany({ where: { id: addressId, userId: user.id } });
  if (deleted.count === 0) return { ok: false };

  // Promote another address to default if the default one was removed.
  const remaining = await prisma.address.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });
  if (remaining && !(await prisma.address.findFirst({ where: { userId: user.id, isDefault: true } }))) {
    await prisma.address.update({ where: { id: remaining.id }, data: { isDefault: true } });
  }

  revalidatePath("/account/addresses");
  return { ok: true };
}

export async function setDefaultAddressAction(addressId: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false };

  const owned = await prisma.address.findFirst({
    where: { id: addressId, userId: user.id },
    select: { id: true },
  });
  if (!owned) return { ok: false };

  await prisma.$transaction([
    prisma.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } }),
    prisma.address.update({ where: { id: addressId }, data: { isDefault: true } }),
  ]);

  revalidatePath("/account/addresses");
  return { ok: true };
}
