"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { restoreStockForOrder } from "@/server/orders";
import { notifyOrderStatusChange } from "@/server/notify-order";
import { slugify } from "@/lib/utils";
import { echoValues, type FormState } from "@/lib/form-state";
import {
  categorySchema,
  couponSchema,
  fieldErrors,
  orderStatusSchema,
  paymentStatusSchema,
  productSchema,
} from "@/lib/validation";
import type { OrderStatus } from "@/generated/prisma";

/**
 * Every action in this file calls `requireAdmin()` first. The edge proxy only
 * provides a fast redirect — this is the actual authorisation check, and it
 * re-reads the user from the database on every call.
 */

/**
 * Variant SKUs must be unique across the whole catalogue, so they are derived
 * from the product SKU plus the size and colour rather than a positional
 * index — an index would collide with an existing variant when new ones are
 * added to a product during an edit.
 */
function variantSku(productSku: string, size: string, color: string, index: number) {
  const clean = (value: string) => value.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return `${productSku}-${clean(size).slice(0, 6) || index + 1}-${clean(color).slice(0, 4) || index + 1}`;
}

function refreshCatalog() {
  revalidateTag("categories", "max");
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

/** Parses the JSON payloads the product form submits for images and variants. */
function parseProductForm(formData: FormData) {
  const number = (key: string) => {
    const raw = formData.get(key);
    if (raw === null || raw === "") return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
  };

  const json = <T,>(key: string, fallback: T): T => {
    try {
      const raw = formData.get(key);
      return raw ? (JSON.parse(String(raw)) as T) : fallback;
    } catch {
      return fallback;
    }
  };

  return {
    name: String(formData.get("name") ?? "").trim(),
    slug: String(formData.get("slug") ?? "").trim(),
    sku: String(formData.get("sku") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    details: String(formData.get("details") ?? "").trim(),
    price: number("price") ?? 0,
    salePrice: number("salePrice"),
    categoryId: String(formData.get("categoryId") ?? ""),
    subcategoryId: String(formData.get("subcategoryId") ?? ""),
    status: String(formData.get("status") ?? "DRAFT") as "DRAFT" | "ACTIVE" | "ARCHIVED",
    isFeatured: formData.get("isFeatured") === "on",
    isNewArrival: formData.get("isNewArrival") === "on",
    isBestSeller: formData.get("isBestSeller") === "on",
    tags: String(formData.get("tags") ?? "")
      .split(",")
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean),
    images: json<{ url: string; alt: string }[]>("images", []),
    variants: json<
      { id?: string; size: string; color: string; colorHex: string; stock: number; priceDiff: number }[]
    >("variants", []),
  };
}

export async function saveProductAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const productId = String(formData.get("productId") ?? "");
  const parsed = productSchema.safeParse(parseProductForm(formData));

  if (!parsed.success) {
    return {
      ok: false,
      errors: fieldErrors(parsed.error),
      message: "Please check the highlighted fields.",
      values: echoValues(formData),
    };
  }

  const data = parsed.data;
  const slug = slugify(data.slug || data.name);

  // Slug and SKU must stay unique across the catalogue.
  const clash = await prisma.product.findFirst({
    where: {
      OR: [{ slug }, { sku: data.sku }],
      ...(productId ? { NOT: { id: productId } } : {}),
    },
    select: { slug: true, sku: true },
  });
  if (clash) {
    return {
      ok: false,
      errors:
        clash.slug === slug
          ? { slug: "Another product already uses this URL slug." }
          : { sku: "Another product already uses this SKU." },
      values: echoValues(formData),
    };
  }

  // Variants must be unique on size + colour, or the database will reject them.
  const seen = new Set<string>();
  for (const variant of data.variants) {
    const key = `${variant.size.toLowerCase()}|${variant.color.toLowerCase()}`;
    if (seen.has(key)) {
      return {
        ok: false,
        errors: { variants: `Duplicate variant: ${variant.size} / ${variant.color}.` },
        values: echoValues(formData),
      };
    }
    seen.add(key);
  }

  const base = {
    name: data.name,
    slug,
    sku: data.sku,
    description: data.description,
    details: data.details || null,
    price: data.price,
    salePrice: data.salePrice && data.salePrice > 0 ? data.salePrice : null,
    categoryId: data.categoryId,
    subcategoryId: data.subcategoryId || null,
    status: data.status,
    isFeatured: data.isFeatured,
    isNewArrival: data.isNewArrival,
    isBestSeller: data.isBestSeller,
    tags: data.tags,
  };

  let savedId = productId;

  try {
    if (productId) {
      await prisma.$transaction(async (tx) => {
        await tx.product.update({ where: { id: productId }, data: base });

        await tx.productImage.deleteMany({ where: { productId } });
        if (data.images.length > 0) {
          await tx.productImage.createMany({
            data: data.images.map((image, index) => ({
              productId,
              url: image.url,
              alt: image.alt || `${data.name} — image ${index + 1}`,
              position: index,
            })),
          });
        }

        // Variants are matched by id so existing stock and cart references
        // survive an edit; only genuinely removed ones are deleted.
        const keepIds = data.variants.map((v) => v.id).filter(Boolean) as string[];
        await tx.productVariant.deleteMany({
          where: { productId, id: { notIn: keepIds.length ? keepIds : ["__none__"] } },
        });

        for (const [index, variant] of data.variants.entries()) {
          if (variant.id) {
            await tx.productVariant.update({
              where: { id: variant.id },
              data: {
                size: variant.size,
                color: variant.color,
                colorHex: variant.colorHex,
                stock: variant.stock,
                priceDiff: variant.priceDiff,
              },
            });
          } else {
            await tx.productVariant.create({
              data: {
                productId,
                size: variant.size,
                color: variant.color,
                colorHex: variant.colorHex,
                stock: variant.stock,
                priceDiff: variant.priceDiff,
                sku: variantSku(data.sku, variant.size, variant.color, index),
              },
            });
          }
        }
      });
    } else {
      const created = await prisma.product.create({
        data: {
          ...base,
          images: {
            createMany: {
              data: data.images.map((image, index) => ({
                url: image.url,
                alt: image.alt || `${data.name} — image ${index + 1}`,
                position: index,
              })),
            },
          },
          variants: {
            createMany: {
              data: data.variants.map((variant, index) => ({
                size: variant.size,
                color: variant.color,
                colorHex: variant.colorHex,
                stock: variant.stock,
                priceDiff: variant.priceDiff,
                sku: variantSku(data.sku, variant.size, variant.color, index),
              })),
            },
          },
        },
      });
      savedId = created.id;
    }
  } catch (error) {
    console.error("Failed to save product", error);
    return {
      ok: false,
      message: "Could not save the product. Check that the SKU and variants are unique.",
      values: echoValues(formData),
    };
  }

  refreshCatalog();
  revalidatePath(`/products/${slug}`);
  redirect(`/admin/products/${savedId}?saved=1`);
}

export async function deleteProductAction(productId: string) {
  await requireAdmin();

  // Products that appear on an order are archived rather than deleted, so
  // order history keeps its link to the product.
  const orderCount = await prisma.orderItem.count({ where: { productId } });

  if (orderCount > 0) {
    await prisma.product.update({ where: { id: productId }, data: { status: "ARCHIVED" } });
    refreshCatalog();
    return {
      ok: true,
      archived: true,
      message: "This product appears on past orders, so it was archived instead of deleted.",
    };
  }

  await prisma.product.delete({ where: { id: productId } });
  refreshCatalog();
  return { ok: true, archived: false, message: "Product deleted." };
}

export async function updateVariantStockAction(variantId: string, stock: number) {
  await requireAdmin();
  const value = Math.max(0, Math.trunc(stock));

  await prisma.productVariant.update({ where: { id: variantId }, data: { stock: value } });
  refreshCatalog();
  revalidatePath("/admin/inventory");
  return { ok: true, stock: value };
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export async function saveCategoryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const categoryId = String(formData.get("categoryId") ?? "");
  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") ?? "",
    description: formData.get("description") ?? "",
    imageUrl: formData.get("imageUrl") ?? "",
    parentId: formData.get("parentId") ?? "",
    position: Number(formData.get("position") ?? 0),
    isActive: formData.get("isActive") === "on",
  });

  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error), values: echoValues(formData) };
  }

  const data = parsed.data;
  const slug = slugify(data.slug || data.name);

  const clash = await prisma.category.findFirst({
    where: { slug, ...(categoryId ? { NOT: { id: categoryId } } : {}) },
    select: { id: true },
  });
  if (clash) {
    return {
      ok: false,
      errors: { slug: "Another category already uses this URL slug." },
      values: echoValues(formData),
    };
  }

  // A category cannot be its own parent.
  if (categoryId && data.parentId === categoryId) {
    return {
      ok: false,
      errors: { parentId: "A category cannot be its own parent." },
      values: echoValues(formData),
    };
  }

  const payload = {
    name: data.name,
    slug,
    description: data.description || null,
    imageUrl: data.imageUrl || null,
    parentId: data.parentId || null,
    position: data.position,
    isActive: data.isActive,
  };

  if (categoryId) {
    await prisma.category.update({ where: { id: categoryId }, data: payload });
  } else {
    await prisma.category.create({ data: payload });
  }

  refreshCatalog();
  revalidatePath("/admin/categories");
  return { ok: true, message: categoryId ? "Category updated." : "Category created." };
}

export async function deleteCategoryAction(categoryId: string) {
  await requireAdmin();

  const [productCount, childCount] = await Promise.all([
    prisma.product.count({ where: { OR: [{ categoryId }, { subcategoryId: categoryId }] } }),
    prisma.category.count({ where: { parentId: categoryId } }),
  ]);

  if (productCount > 0) {
    return { ok: false, message: `${productCount} product(s) still use this category.` };
  }
  if (childCount > 0) {
    return { ok: false, message: `This category has ${childCount} subcategor${childCount === 1 ? "y" : "ies"}.` };
  }

  await prisma.category.delete({ where: { id: categoryId } });
  refreshCatalog();
  revalidatePath("/admin/categories");
  return { ok: true, message: "Category deleted." };
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

const STATUS_TIMESTAMPS: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: "confirmedAt",
  SHIPPED: "shippedAt",
  DELIVERED: "deliveredAt",
  CANCELLED: "cancelledAt",
};

export async function updateOrderStatusAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const parsed = orderStatusSchema.safeParse({
    orderId: formData.get("orderId"),
    status: formData.get("status"),
    note: formData.get("note") ?? "",
    trackingNumber: formData.get("trackingNumber") ?? "",
    courier: formData.get("courier") ?? "",
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  const { orderId, status, note, trackingNumber, courier } = parsed.data;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, orderNumber: true, status: true },
  });
  if (!order) return { ok: false, message: "Order not found." };

  if (order.status === status && !note && !trackingNumber && !courier) {
    return { ok: true, message: "Nothing changed." };
  }

  const timestampField = STATUS_TIMESTAMPS[status];

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: orderId },
      data: {
        status,
        trackingNumber: trackingNumber || undefined,
        courier: courier || undefined,
        ...(timestampField ? { [timestampField]: new Date() } : {}),
      },
    });

    await tx.orderEvent.create({
      data: {
        orderId,
        label: `Status changed to ${status.toLowerCase()}`,
        note: note || null,
      },
    });
  });

  // Cancelling puts the stock back so inventory stays accurate.
  if (status === "CANCELLED" && order.status !== "CANCELLED") {
    await restoreStockForOrder(orderId);
    await prisma.orderEvent.create({
      data: { orderId, label: "Stock returned to inventory" },
    });
  }

  // Let the customer know the status moved on.
  if (order.status !== status) await notifyOrderStatusChange(orderId, status);

  revalidatePath(`/admin/orders/${order.orderNumber}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  revalidatePath("/account/orders");
  return { ok: true, message: "Order updated." };
}

export async function updatePaymentStatusAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const parsed = paymentStatusSchema.safeParse({
    orderId: formData.get("orderId"),
    status: formData.get("status"),
    reference: formData.get("reference") ?? "",
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  const { orderId, status, reference } = parsed.data;

  const payment = await prisma.payment.findUnique({ where: { orderId } });
  if (!payment) return { ok: false, message: "No payment record for this order." };

  await prisma.$transaction([
    prisma.payment.update({
      where: { orderId },
      data: {
        status,
        reference: reference || payment.reference,
        paidAt: status === "PAID" ? new Date() : null,
      },
    }),
    prisma.orderEvent.create({
      data: {
        orderId,
        label: `Payment marked ${status.replace("_", " ").toLowerCase()}`,
        note: reference ? `Reference: ${reference}` : null,
      },
    }),
  ]);

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { orderNumber: true },
  });

  if (order) revalidatePath(`/admin/orders/${order.orderNumber}`);
  revalidatePath("/admin/orders");
  return { ok: true, message: "Payment updated." };
}

// ---------------------------------------------------------------------------
// Coupons
// ---------------------------------------------------------------------------

export async function saveCouponAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const couponId = String(formData.get("couponId") ?? "");
  const nullableNumber = (key: string) => {
    const raw = formData.get(key);
    if (raw === null || raw === "") return null;
    const value = Number(raw);
    return Number.isFinite(value) ? Math.trunc(value) : null;
  };

  const parsed = couponSchema.safeParse({
    code: formData.get("code"),
    description: formData.get("description") ?? "",
    type: formData.get("type"),
    value: Number(formData.get("value") ?? 0),
    minOrder: Number(formData.get("minOrder") ?? 0),
    maxDiscount: nullableNumber("maxDiscount"),
    usageLimit: nullableNumber("usageLimit"),
    startsAt: formData.get("startsAt") ?? "",
    expiresAt: formData.get("expiresAt") ?? "",
    isActive: formData.get("isActive") === "on",
  });

  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error), values: echoValues(formData) };
  }

  const data = parsed.data;
  const clash = await prisma.coupon.findFirst({
    where: { code: data.code, ...(couponId ? { NOT: { id: couponId } } : {}) },
    select: { id: true },
  });
  if (clash) {
    return {
      ok: false,
      errors: { code: "A coupon with this code already exists." },
      values: echoValues(formData),
    };
  }

  const payload = {
    code: data.code,
    description: data.description || null,
    type: data.type,
    value: data.value,
    minOrder: data.minOrder,
    maxDiscount: data.maxDiscount ?? null,
    usageLimit: data.usageLimit ?? null,
    startsAt: data.startsAt ? new Date(data.startsAt) : null,
    expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
    isActive: data.isActive,
  };

  if (couponId) {
    await prisma.coupon.update({ where: { id: couponId }, data: payload });
  } else {
    await prisma.coupon.create({ data: payload });
  }

  revalidatePath("/admin/coupons");
  return { ok: true, message: couponId ? "Coupon updated." : "Coupon created." };
}

export async function deleteCouponAction(couponId: string) {
  await requireAdmin();

  const used = await prisma.order.count({ where: { couponId } });
  if (used > 0) {
    // Keep the record so past orders still show which code was used.
    await prisma.coupon.update({ where: { id: couponId }, data: { isActive: false } });
    revalidatePath("/admin/coupons");
    return {
      ok: true,
      message: "This coupon has been used on orders, so it was deactivated instead of deleted.",
    };
  }

  await prisma.coupon.delete({ where: { id: couponId } });
  revalidatePath("/admin/coupons");
  return { ok: true, message: "Coupon deleted." };
}

// ---------------------------------------------------------------------------
// Customers & messages
// ---------------------------------------------------------------------------

export async function toggleCustomerActiveAction(userId: string) {
  const admin = await requireAdmin();
  if (admin.id === userId) return { ok: false, message: "You cannot deactivate your own account." };

  const user = await prisma.user.findFirst({
    where: { id: userId, role: "CUSTOMER" },
    select: { id: true, isActive: true },
  });
  if (!user) return { ok: false, message: "Customer not found." };

  await prisma.user.update({ where: { id: userId }, data: { isActive: !user.isActive } });
  revalidatePath("/admin/customers");
  revalidatePath(`/admin/customers/${userId}`);
  return {
    ok: true,
    message: user.isActive ? "Customer deactivated." : "Customer reactivated.",
  };
}

export async function markMessageReadAction(messageId: string, isRead: boolean) {
  await requireAdmin();
  await prisma.contactMessage.update({ where: { id: messageId }, data: { isRead } });
  revalidatePath("/admin/messages");
  revalidatePath("/admin");
  return { ok: true };
}
