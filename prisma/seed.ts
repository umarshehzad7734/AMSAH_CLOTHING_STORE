/**
 * Seeds the database with DUMMY data so every part of the storefront can be
 * exercised end to end. Safe to re-run: it upserts by unique key rather than
 * wiping the database, so real products added through the admin dashboard are
 * left untouched.
 *
 * Run with:  npm run db:seed
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { seedCategories, seedProducts } from "../scripts/catalog.mjs";

type SeedColor = { name: string; hex: string };
type SeedProduct = {
  name: string; slug: string; sku: string;
  category: string; subcategory: string;
  description: string; details: string;
  price: number; salePrice: number | null;
  tags: string[]; sizes: string[]; colors: SeedColor[];
  stock: number; imageCount: number;
  isFeatured: boolean; isNewArrival: boolean; isBestSeller: boolean;
  soldCount: number;
};
type SeedCategory = {
  slug: string; name: string; description: string; image: string;
  children: { slug: string; name: string; description: string }[];
};

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set — see .env.example");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  console.log("Seeding AMSAH dummy data…\n");

  // --- Accounts ------------------------------------------------------------
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@amsah.example";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "Admin@12345";
  const customerEmail = process.env.SEED_CUSTOMER_EMAIL ?? "customer@amsah.example";
  const customerPassword = process.env.SEED_CUSTOMER_PASSWORD ?? "Customer@12345";

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN" },
    create: {
      email: adminEmail,
      name: "AMSAH Admin",
      passwordHash: await bcrypt.hash(adminPassword, 12),
      role: "ADMIN",
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: customerEmail },
    update: {},
    create: {
      email: customerEmail,
      name: "Sample Customer",
      phone: "+92 300 0000000",
      passwordHash: await bcrypt.hash(customerPassword, 12),
      role: "CUSTOMER",
    },
  });

  await prisma.address.deleteMany({ where: { userId: customer.id } });
  await prisma.address.create({
    data: {
      userId: customer.id,
      label: "Home",
      fullName: "Sample Customer",
      phone: "+92 300 0000000",
      line1: "House 12, Street 4, Sample Block",
      city: "Lahore",
      province: "Punjab",
      postalCode: "54000",
      isDefault: true,
    },
  });
  console.log(`  Accounts:   ${admin.email} (admin), ${customer.email} (customer)`);

  // --- Categories ----------------------------------------------------------
  const categoryIds = new Map<string, string>();
  let position = 0;

  for (const parent of seedCategories as SeedCategory[]) {
    const created = await prisma.category.upsert({
      where: { slug: parent.slug },
      update: { name: parent.name, description: parent.description, imageUrl: parent.image, position },
      create: {
        slug: parent.slug,
        name: parent.name,
        description: parent.description,
        imageUrl: parent.image,
        position,
      },
    });
    categoryIds.set(parent.slug, created.id);
    position++;

    let childPosition = 0;
    for (const child of parent.children) {
      const childSlug = `${parent.slug}-${child.slug}`;
      const createdChild = await prisma.category.upsert({
        where: { slug: childSlug },
        update: { name: child.name, description: child.description, parentId: created.id, position: childPosition },
        create: {
          slug: childSlug,
          name: child.name,
          description: child.description,
          parentId: created.id,
          position: childPosition,
        },
      });
      // Products reference subcategories by their short slug within a parent.
      categoryIds.set(`${parent.slug}/${child.slug}`, createdChild.id);
      childPosition++;
    }
  }
  console.log(`  Categories: ${categoryIds.size} (top level + subcategories)`);

  // --- Products, images and variants --------------------------------------
  let variantCount = 0;

  for (const p of seedProducts as SeedProduct[]) {
    const categoryId = categoryIds.get(p.category);
    const subcategoryId = categoryIds.get(`${p.category}/${p.subcategory}`);
    if (!categoryId) throw new Error(`Unknown category "${p.category}" for ${p.slug}`);

    const data = {
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      description: p.description,
      details: p.details,
      price: p.price,
      salePrice: p.salePrice,
      categoryId,
      subcategoryId: subcategoryId ?? null,
      status: "ACTIVE" as const,
      isFeatured: p.isFeatured,
      isNewArrival: p.isNewArrival,
      isBestSeller: p.isBestSeller,
      tags: p.tags,
      soldCount: p.soldCount,
    };

    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: data,
      create: data,
    });

    // Images — replaced wholesale so re-seeding keeps them in the right order.
    await prisma.productImage.deleteMany({ where: { productId: product.id } });
    await prisma.productImage.createMany({
      data: Array.from({ length: p.imageCount }, (_, i) => ({
        productId: product.id,
        url: `/products/${p.slug}-${i + 1}.svg`,
        alt: `${p.name} — placeholder image ${i + 1}`,
        position: i,
      })),
    });

    // Variants — upserted so stock edited in the admin dashboard survives.
    for (const size of p.sizes) {
      for (const color of p.colors) {
        const variantSku = `${p.sku}-${size.replace(/[^A-Z0-9]/gi, "").toUpperCase()}-${color.name
          .replace(/[^A-Za-z]/g, "")
          .slice(0, 4)
          .toUpperCase()}`;
        // Vary stock a little so "low stock" and "sold out" states are testable.
        const spread = (p.sizes.indexOf(size) + p.colors.indexOf(color)) % 5;
        const stock = Math.max(0, p.stock - spread * 4);

        await prisma.productVariant.upsert({
          where: { productId_size_color: { productId: product.id, size, color: color.name } },
          update: { colorHex: color.hex, sku: variantSku },
          create: {
            productId: product.id,
            size,
            color: color.name,
            colorHex: color.hex,
            sku: variantSku,
            stock,
          },
        });
        variantCount++;
      }
    }
  }
  console.log(`  Products:   ${seedProducts.length} with ${variantCount} variants`);

  // --- Coupons -------------------------------------------------------------
  const coupons = [
    {
      code: "WELCOME10",
      description: "10% off your first order.",
      type: "PERCENTAGE" as const,
      value: 10,
      minOrder: 3000,
      maxDiscount: 1500,
      usageLimit: null,
      isActive: true,
    },
    {
      code: "AMSAH500",
      description: "Rs. 500 off orders over Rs. 6,000.",
      type: "FIXED" as const,
      value: 500,
      minOrder: 6000,
      maxDiscount: null,
      usageLimit: 200,
      isActive: true,
    },
    {
      code: "EIDSALE20",
      description: "20% off, capped at Rs. 3,000.",
      type: "PERCENTAGE" as const,
      value: 20,
      minOrder: 8000,
      maxDiscount: 3000,
      usageLimit: 100,
      isActive: true,
    },
    {
      code: "EXPIRED5",
      description: "Expired coupon, used to test validation.",
      type: "PERCENTAGE" as const,
      value: 5,
      minOrder: 0,
      maxDiscount: null,
      usageLimit: null,
      isActive: true,
      expiresAt: new Date("2024-01-01"),
    },
  ];

  for (const coupon of coupons) {
    await prisma.coupon.upsert({
      where: { code: coupon.code },
      update: coupon,
      create: coupon,
    });
  }
  console.log(`  Coupons:    ${coupons.length}`);

  // --- A delivered order and sample reviews --------------------------------
  // Reviews can only be written by someone who has received the product, so the
  // sample customer gets a delivered order to make the feature demonstrable.
  // Four products are delivered but only three are reviewed, so both the
  // "waiting for your review" and "your reviews" states are demonstrable.
  const reviewTargets = await prisma.product.findMany({
    where: {
      slug: {
        in: [
          "meher-three-piece-lawn-suit",
          "areej-stitched-kurta-set",
          "amal-cotton-frock",
          "hamza-kurta-shalwar-set",
        ],
      },
    },
    include: { variants: { take: 1 }, images: { take: 1, orderBy: { position: "asc" } } },
  });

  const SAMPLE_ORDER_NUMBER = "AMS-SAMPLE01";
  const existingSampleOrder = await prisma.order.findUnique({
    where: { orderNumber: SAMPLE_ORDER_NUMBER },
    select: { id: true },
  });

  if (!existingSampleOrder && reviewTargets.length > 0) {
    const items = reviewTargets.map((product) => {
      const variant = product.variants[0];
      const unitPrice = product.salePrice ?? product.price;
      return {
        productId: product.id,
        variantId: variant?.id ?? null,
        productName: product.name,
        productSlug: product.slug,
        imageUrl: product.images[0]?.url ?? null,
        size: variant?.size ?? "One Size",
        color: variant?.color ?? "Ivory",
        sku: variant?.sku ?? product.sku,
        unitPrice,
        quantity: 1,
        lineTotal: unitPrice,
      };
    });
    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);

    const order = await prisma.order.create({
      data: {
        orderNumber: SAMPLE_ORDER_NUMBER,
        userId: customer.id,
        status: "DELIVERED",
        customerName: "Sample Customer",
        customerEmail: customerEmail,
        customerPhone: "+92 300 0000000",
        shippingLine1: "House 12, Street 4, Sample Block",
        shippingCity: "Lahore",
        shippingProvince: "Punjab",
        shippingPostalCode: "54000",
        subtotal,
        shippingAmount: 0,
        discountAmount: 0,
        total: subtotal,
        confirmedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10),
        shippedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7),
        deliveredAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4),
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12),
        items: { createMany: { data: items } },
        events: {
          createMany: {
            data: [
              { label: "Order placed", note: "Sample data" },
              { label: "Status changed to delivered", note: "Sample data" },
            ],
          },
        },
      },
    });

    await prisma.payment.create({
      data: {
        orderId: order.id,
        method: "COD",
        status: "PAID",
        amount: subtotal,
        paidAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4),
      },
    });
    console.log(`  Sample order: ${SAMPLE_ORDER_NUMBER} (delivered, so reviews can be written)`);
  }

  const sampleReviews = [
    {
      slug: "meher-three-piece-lawn-suit",
      rating: 5,
      title: "Lovely fabric, true to size",
      body: "The lawn is soft and the print is exactly as pictured. I took my usual size and it stitched up beautifully. Would order again.",
    },
    {
      slug: "areej-stitched-kurta-set",
      rating: 4,
      title: "Comfortable for everyday",
      body: "Good cotton and roomy enough to move in. The trouser is slightly long on me but that was easily fixed.",
    },
    {
      slug: "amal-cotton-frock",
      rating: 5,
      title: "Held up to a toddler",
      body: "Washed several times already and the colour has not faded at all. The lining makes it comfortable in the heat.",
    },
  ];

  let reviewCount = 0;
  for (const sample of sampleReviews) {
    const product = reviewTargets.find((p) => p.slug === sample.slug);
    if (!product) continue;
    await prisma.review.upsert({
      where: { productId_userId: { productId: product.id, userId: customer.id } },
      update: { rating: sample.rating, title: sample.title, body: sample.body },
      create: {
        productId: product.id,
        userId: customer.id,
        rating: sample.rating,
        title: sample.title,
        body: sample.body,
      },
    });
    reviewCount++;
  }
  console.log(`  Reviews:    ${reviewCount} (sample)`);

  console.log("\nDone. Sign in with:");
  console.log(`  Admin    → ${adminEmail} / ${adminPassword}`);
  console.log(`  Customer → ${customerEmail} / ${customerPassword}`);
  console.log("\nAll product data is DUMMY placeholder content.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
