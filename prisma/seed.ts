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
// @ts-expect-error — plain JS data module shared with the image generator.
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
