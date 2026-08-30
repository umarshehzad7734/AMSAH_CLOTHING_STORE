import "server-only";
import { prisma } from "@/lib/prisma";

export async function getUserProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, phone: true, createdAt: true },
  });
}

export async function getUserAddresses(userId: string) {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
}

export async function getUserOrders(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      items: { select: { id: true, productName: true, imageUrl: true, quantity: true, size: true, color: true } },
      payment: { select: { method: true, status: true } },
    },
  });
}

export async function getUserOrder(userId: string, orderNumber: string) {
  return prisma.order.findFirst({
    where: { orderNumber, userId },
    include: { items: true, payment: true, events: { orderBy: { createdAt: "asc" } } },
  });
}

/** Dashboard counters for the account landing page. */
export async function getAccountSummary(userId: string) {
  const [orderCount, activeOrders, wishlistCount, addressCount] = await Promise.all([
    prisma.order.count({ where: { userId } }),
    prisma.order.count({
      where: { userId, status: { in: ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"] } },
    }),
    prisma.wishlistItem.count({ where: { userId } }),
    prisma.address.count({ where: { userId } }),
  ]);
  return { orderCount, activeOrders, wishlistCount, addressCount };
}
