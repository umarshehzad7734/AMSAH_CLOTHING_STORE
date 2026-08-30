import { z } from "zod";
import { commerceConfig } from "@/config/site";

/** Pakistani mobile / landline numbers, tolerant of spaces, dashes and +92. */
const phoneRegex = /^(\+92|0092|92|0)?[\s-]?3?\d{2}[\s-]?\d{7,8}$/;

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .email("Enter a valid email address")
  .max(200)
  .toLowerCase();

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(100, "Password is too long")
  .regex(/[a-z]/, "Include at least one lowercase letter")
  .regex(/[A-Z]/, "Include at least one uppercase letter")
  .regex(/[0-9]/, "Include at least one number");

export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Phone number is required")
  .regex(phoneRegex, "Enter a valid Pakistani phone number, e.g. 0300 1234567");

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name").max(80),
    email: emailSchema,
    phone: z.string().trim().max(30).optional().or(z.literal("")),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10, "This reset link is not valid"),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const PROVINCES = [
  "Punjab",
  "Sindh",
  "Khyber Pakhtunkhwa",
  "Balochistan",
  "Gilgit-Baltistan",
  "Azad Jammu & Kashmir",
  "Islamabad Capital Territory",
] as const;

export const addressSchema = z.object({
  label: z.string().trim().max(30).default("Home"),
  fullName: z.string().trim().min(2, "Enter the recipient's full name").max(80),
  phone: phoneSchema,
  line1: z.string().trim().min(5, "Enter the street address").max(160),
  line2: z.string().trim().max(160).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Enter the city").max(60),
  province: z.enum(PROVINCES, { message: "Select a province" }),
  postalCode: z.string().trim().max(12).optional().or(z.literal("")),
  isDefault: z.boolean().default(false),
});

export const cartItemSchema = z.object({
  variantId: z.string().min(1, "Select a size and colour"),
  quantity: z
    .number()
    .int()
    .min(1, "Quantity must be at least 1")
    .max(commerceConfig.maxQuantityPerItem, `Maximum ${commerceConfig.maxQuantityPerItem} per item`),
});

export const PAYMENT_METHODS = ["COD", "BANK_TRANSFER", "JAZZCASH", "EASYPAISA"] as const;

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Enter your full name").max(80),
  customerEmail: emailSchema,
  customerPhone: phoneSchema,
  line1: z.string().trim().min(5, "Enter the street address").max(160),
  line2: z.string().trim().max(160).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Enter the city").max(60),
  province: z.enum(PROVINCES, { message: "Select a province" }),
  postalCode: z.string().trim().max(12).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  paymentMethod: z.enum(PAYMENT_METHODS, { message: "Choose a payment method" }),
  couponCode: z.string().trim().max(40).optional().or(z.literal("")),
  saveAddress: z.boolean().default(false),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: emailSchema,
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  subject: z.string().trim().min(3, "Enter a subject").max(120),
  message: z.string().trim().min(10, "Tell us a little more").max(2000),
});

export const newsletterSchema = z.object({ email: emailSchema });

export const trackOrderSchema = z.object({
  orderNumber: z.string().trim().min(4, "Enter your order number").max(40).toUpperCase(),
  email: emailSchema,
});

// --- Admin ------------------------------------------------------------------

export const productSchema = z.object({
  name: z.string().trim().min(2, "Enter a product name").max(140),
  slug: z.string().trim().max(140).optional().or(z.literal("")),
  sku: z.string().trim().min(2, "Enter a SKU").max(60),
  description: z.string().trim().min(10, "Write a short description").max(4000),
  details: z.string().trim().max(4000).optional().or(z.literal("")),
  price: z.number().int().min(1, "Price must be greater than zero").max(10_000_000),
  salePrice: z.number().int().min(0).max(10_000_000).nullable().optional(),
  categoryId: z.string().min(1, "Choose a category"),
  subcategoryId: z.string().optional().or(z.literal("")),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  tags: z.array(z.string().trim().min(1)).max(30).default([]),
  images: z
    .array(z.object({ url: z.string().trim().min(1), alt: z.string().trim().max(200) }))
    .max(12)
    .default([]),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        size: z.string().trim().min(1, "Size is required").max(20),
        color: z.string().trim().min(1, "Colour is required").max(40),
        colorHex: z
          .string()
          .trim()
          .regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #C9A6A0")
          .default("#D8CEC2"),
        stock: z.number().int().min(0).max(100000),
        priceDiff: z.number().int().min(-1_000_000).max(1_000_000).default(0),
      }),
    )
    .min(1, "Add at least one size and colour")
    .max(120),
}).refine(
  (data) => data.salePrice == null || data.salePrice === 0 || data.salePrice < data.price,
  { message: "Sale price must be lower than the regular price", path: ["salePrice"] },
);

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Enter a category name").max(80),
  slug: z.string().trim().max(80).optional().or(z.literal("")),
  description: z.string().trim().max(600).optional().or(z.literal("")),
  imageUrl: z.string().trim().max(400).optional().or(z.literal("")),
  parentId: z.string().optional().or(z.literal("")),
  position: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

export const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, "Codes must be at least 3 characters")
      .max(40)
      .regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, hyphens and underscores only")
      .toUpperCase(),
    description: z.string().trim().max(200).optional().or(z.literal("")),
    type: z.enum(["PERCENTAGE", "FIXED"]),
    value: z.number().int().min(1, "Enter a discount value").max(10_000_000),
    minOrder: z.number().int().min(0).max(10_000_000).default(0),
    maxDiscount: z.number().int().min(0).max(10_000_000).nullable().optional(),
    usageLimit: z.number().int().min(0).max(1_000_000).nullable().optional(),
    startsAt: z.string().optional().or(z.literal("")),
    expiresAt: z.string().optional().or(z.literal("")),
    isActive: z.boolean().default(true),
  })
  .refine((d) => d.type !== "PERCENTAGE" || d.value <= 100, {
    message: "A percentage discount cannot exceed 100",
    path: ["value"],
  });

export const orderStatusSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum([
    "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED",
  ]),
  note: z.string().trim().max(400).optional().or(z.literal("")),
  trackingNumber: z.string().trim().max(80).optional().or(z.literal("")),
  courier: z.string().trim().max(80).optional().or(z.literal("")),
});

export const paymentStatusSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum(["UNPAID", "AWAITING_VERIFICATION", "PAID", "FAILED", "REFUNDED"]),
  reference: z.string().trim().max(120).optional().or(z.literal("")),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1, "Choose a rating").max(5),
  title: z.string().trim().max(120).optional().or(z.literal("")),
  body: z.string().trim().min(10, "Write at least a sentence").max(2000),
});

/** Flattens a ZodError into `{ field: message }` for form rendering. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}
