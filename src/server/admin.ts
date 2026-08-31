import "server-only";
import { prisma } from "@/lib/prisma";
import type { OrderStatus, Prisma, ProductStatus } from "@/generated/prisma";

/** Stock at or below this count is flagged as "low" in the dashboard. */
export { LOW_STOCK_THRESHOLD } from "@/server/admin.shared";
import { LOW_STOCK_THRESHOLD } from "@/server/admin.shared";

// ---------------------------------------------------------------------------
// Dashboard analytics
// ---------------------------------------------------------------------------

export async function getDashboardStats() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    revenueAll,
    revenueMonth,
    orderCount,
    pendingCount,
    deliveredCount,
    cancelledCount,
    customerCount,
    productCount,
    draftCount,
    lowStockCount,
    outOfStockCount,
    unreadMessages,
    newsletterCount,
  ] = await Promise.all([
    // Revenue only counts orders that were not cancelled or returned.
    prisma.order.aggregate({
      where: { status: { notIn: ["CANCELLED", "RETURNED"] } },
      _sum: { total: true },
    }),
    prisma.order.aggregate({
      where: { status: { notIn: ["CANCELLED", "RETURNED"] }, createdAt: { gte: monthStart } },
      _sum: { total: true },
    }),
    prisma.order.count(),
    prisma.order.count({ where: { status: { in: ["PENDING", "CONFIRMED", "PROCESSING"] } } }),
    prisma.order.count({ where: { status: "DELIVERED" } }),
    prisma.order.count({ where: { status: "CANCELLED" } }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.product.count({ where: { status: "ACTIVE" } }),
    prisma.product.count({ where: { status: "DRAFT" } }),
    prisma.productVariant.count({ where: { stock: { gt: 0, lte: LOW_STOCK_THRESHOLD } } }),
    prisma.productVariant.count({ where: { stock: 0 } }),
    prisma.contactMessage.count({ where: { isRead: false } }),
    prisma.newsletterSubscriber.count(),
  ]);

  return {
    revenueAll: revenueAll._sum.total ?? 0,
    revenueMonth: revenueMonth._sum.total ?? 0,
    orderCount,
    pendingCount,
    deliveredCount,
    cancelledCount,
    customerCount,
    productCount,
    draftCount,
    lowStockCount,
    outOfStockCount,
    unreadMessages,
    newsletterCount,
  };
}

/** Revenue and order count per day for the last `days` days. */
export async function getRevenueSeries(days = 14) {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (days - 1));

  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: since }, status: { notIn: ["CANCELLED", "RETURNED"] } },
    select: { createdAt: true, total: true },
  });

  const buckets = new Map<string, { revenue: number; orders: number }>();
  for (let i = 0; i < days; i++) {
    const date = new Date(since);
    date.setDate(since.getDate() + i);
    buckets.set(date.toISOString().slice(0, 10), { revenue: 0, orders: 0 });
  }

  for (const order of orders) {
    const key = order.createdAt.toISOString().slice(0, 10);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.revenue += order.total;
      bucket.orders += 1;
    }
  }

  // The label is formatted here rather than in the component: `new Date(...)`
  // during render is impure, and the series is already server-side data.
  return [...buckets.entries()].map(([date, value]) => ({
    date,
    label: new Date(date).toLocaleDateString("en-PK", { day: "numeric", month: "short" }),
    ...value,
  }));
}

export async function getRecentOrders(limit = 8) {
  return prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      items: { select: { id: true } },
      payment: { select: { method: true, status: true } },
    },
  });
}

export async function getTopProducts(limit = 5) {
  return prisma.product.findMany({
    where: { soldCount: { gt: 0 } },
    orderBy: { soldCount: "desc" },
    take: limit,
    select: {
      id: true, name: true, slug: true, soldCount: true, price: true, salePrice: true,
      images: { select: { url: true }, orderBy: { position: "asc" }, take: 1 },
    },
  });
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

export type AdminProductQuery = {
  search?: string;
  status?: ProductStatus;
  categoryId?: string;
  stock?: "low" | "out";
  page?: number;
  perPage?: number;
};

export async function listAdminProducts(query: AdminProductQuery) {
  const perPage = Math.min(Math.max(query.perPage ?? 20, 1), 100);
  const page = Math.max(query.page ?? 1, 1);

  // Conditions are collected into an AND list so they compose cleanly — a
  // top-level OR would otherwise be overwritten by the next filter.
  const conditions: Prisma.ProductWhereInput[] = [];

  if (query.search?.trim()) {
    const term = query.search.trim();
    conditions.push({
      OR: [
        { name: { contains: term, mode: "insensitive" } },
        { sku: { contains: term, mode: "insensitive" } },
        { slug: { contains: term, mode: "insensitive" } },
      ],
    });
  }
  if (query.status) conditions.push({ status: query.status });
  if (query.categoryId) {
    conditions.push({
      OR: [{ categoryId: query.categoryId }, { subcategoryId: query.categoryId }],
    });
  }
  if (query.stock === "out") conditions.push({ variants: { every: { stock: 0 } } });
  if (query.stock === "low") {
    conditions.push({ variants: { some: { stock: { gt: 0, lte: LOW_STOCK_THRESHOLD } } } });
  }

  const where: Prisma.ProductWhereInput = conditions.length ? { AND: conditions } : {};

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: {
        id: true, name: true, slug: true, sku: true, price: true, salePrice: true,
        status: true, isFeatured: true, isNewArrival: true, isBestSeller: true, updatedAt: true,
        category: { select: { name: true } },
        subcategory: { select: { name: true } },
        images: { select: { url: true }, orderBy: { position: "asc" }, take: 1 },
        variants: { select: { stock: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products: products.map((product) => ({
      ...product,
      totalStock: product.variants.reduce((sum, v) => sum + v.stock, 0),
      variantCount: product.variants.length,
    })),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function getAdminProduct(id: string) {
  return prisma.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: { position: "asc" } },
      variants: { orderBy: [{ color: "asc" }, { size: "asc" }] },
    },
  });
}

/** Every variant that is low or out of stock, for the inventory screen. */
export async function getInventory(filter: "all" | "low" | "out" = "all") {
  const where =
    filter === "out"
      ? { stock: 0 }
      : filter === "low"
        ? { stock: { gt: 0, lte: LOW_STOCK_THRESHOLD } }
        : {};

  return prisma.productVariant.findMany({
    where,
    orderBy: [{ stock: "asc" }, { productId: "asc" }],
    take: 300,
    include: {
      product: {
        select: { id: true, name: true, slug: true, sku: true, status: true },
      },
    },
  });
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export type AdminOrderQuery = {
  search?: string;
  status?: OrderStatus;
  page?: number;
  perPage?: number;
};

export async function listAdminOrders(query: AdminOrderQuery) {
  const perPage = Math.min(Math.max(query.perPage ?? 20, 1), 100);
  const page = Math.max(query.page ?? 1, 1);

  const where: Prisma.OrderWhereInput = {};
  if (query.status) where.status = query.status;
  if (query.search?.trim()) {
    const term = query.search.trim();
    where.OR = [
      { orderNumber: { contains: term, mode: "insensitive" } },
      { customerName: { contains: term, mode: "insensitive" } },
      { customerEmail: { contains: term, mode: "insensitive" } },
      { customerPhone: { contains: term, mode: "insensitive" } },
    ];
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      include: {
        items: { select: { id: true, quantity: true } },
        payment: { select: { method: true, status: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return { orders, total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) };
}

export async function getAdminOrder(orderNumber: string) {
  return prisma.order.findUnique({
    where: { orderNumber },
    include: {
      items: true,
      payment: true,
      events: { orderBy: { createdAt: "asc" } },
      user: { select: { id: true, name: true, email: true } },
    },
  });
}

// ---------------------------------------------------------------------------
// Customers
// ---------------------------------------------------------------------------

export async function listCustomers(search?: string) {
  const where: Prisma.UserWhereInput = { role: "CUSTOMER" };
  if (search?.trim()) {
    const term = search.trim();
    where.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { email: { contains: term, mode: "insensitive" } },
      { phone: { contains: term, mode: "insensitive" } },
    ];
  }

  const customers = await prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true, name: true, email: true, phone: true, isActive: true, createdAt: true,
      _count: { select: { orders: true } },
    },
  });

  // Lifetime value per customer, excluding cancelled and returned orders.
  const totals = await prisma.order.groupBy({
    by: ["userId"],
    where: { userId: { in: customers.map((c) => c.id) }, status: { notIn: ["CANCELLED", "RETURNED"] } },
    _sum: { total: true },
  });
  const spendByUser = new Map(totals.map((t) => [t.userId, t._sum.total ?? 0]));

  return customers.map((customer) => ({
    ...customer,
    totalSpend: spendByUser.get(customer.id) ?? 0,
  }));
}

export async function getCustomer(id: string) {
  return prisma.user.findFirst({
    where: { id, role: "CUSTOMER" },
    select: {
      id: true, name: true, email: true, phone: true, isActive: true, createdAt: true,
      addresses: true,
      orders: {
        orderBy: { createdAt: "desc" },
        include: { items: { select: { id: true } }, payment: { select: { status: true } } },
      },
    },
  });
}

// ---------------------------------------------------------------------------
// Coupons, messages, subscribers
// ---------------------------------------------------------------------------

export async function listCoupons() {
  return prisma.coupon.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { orders: true } } },
  });
}

export async function getCoupon(id: string) {
  return prisma.coupon.findUnique({ where: { id } });
}

export async function listContactMessages() {
  return prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
}

export async function listSubscribers() {
  return prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" }, take: 500 });
}
