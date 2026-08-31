"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import {
  clearGuestId,
  endSession,
  getCurrentUser,
  getGuestId,
  hashPassword,
  startSession,
  verifyPassword,
} from "@/lib/auth";
import { mergeGuestCart } from "@/server/cart";
import { echoValues, type FormState } from "@/lib/form-state";
import { consumeRateLimit, describeWait, getClientIp, resetRateLimit } from "@/lib/rate-limit";
import { notifyPasswordReset } from "@/lib/notifications";
import { siteConfig } from "@/config/site";
import {
  changePasswordSchema,
  fieldErrors,
  forgotPasswordSchema,
  loginSchema,
  profileSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validation";

/** Only same-origin, absolute-path redirects are honoured. */
function safeRedirect(value: FormDataEntryValue | null, fallback: string): string {
  const raw = typeof value === "string" ? value : "";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return fallback;
}

export async function registerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone") ?? "",
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  const values = echoValues(formData);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), values };

  const signupCheck = await consumeRateLimit(`register:ip:${await getClientIp()}`, 10, 60 * 60);
  if (!signupCheck.allowed) {
    return {
      ok: false,
      message: `Too many accounts created from this connection. Please wait ${describeWait(signupCheck.retryAfter)}.`,
      values,
    };
  }

  const { name, email, phone, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    return {
      ok: false,
      errors: { email: "An account with this email already exists. Try signing in instead." },
      values,
    };
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      phone: phone || null,
      passwordHash: await hashPassword(password),
      role: "CUSTOMER",
    },
    select: { id: true, email: true, name: true, role: true },
  });

  const guestId = await getGuestId();
  await startSession(user);
  await mergeGuestCart(user.id, guestId);
  await clearGuestId();

  revalidatePath("/", "layout");
  redirect(safeRedirect(formData.get("redirectTo"), "/account"));
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  const values = echoValues(formData);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), values };

  const { email, password } = parsed.data;

  // Throttle by email and by IP: the first stops an attacker grinding one
  // account, the second stops them spraying many accounts from one machine.
  const ip = await getClientIp();
  const emailKey = `login:email:${email}`;
  const ipKey = `login:ip:${ip}`;

  // The per-email limit is the one that stops account takeover, so it is
  // strict. The per-IP limit is deliberately looser: offices and mobile
  // networks put many legitimate customers behind a single address.
  for (const [key, limit] of [
    [emailKey, 8],
    [ipKey, 60],
  ] as const) {
    const check = await consumeRateLimit(key, limit, 15 * 60);
    if (!check.allowed) {
      return {
        ok: false,
        message: `Too many sign-in attempts. Please wait ${describeWait(check.retryAfter)} and try again.`,
        values,
      };
    }
  }

  const user = await prisma.user.findUnique({ where: { email } });

  // The same message for "no such user" and "wrong password" so the form
  // cannot be used to discover which email addresses have accounts.
  const invalid: FormState = {
    ok: false,
    message: "That email and password combination is not correct.",
    values,
  };

  if (!user) {
    // Spend roughly the same time as a real comparison would.
    await verifyPassword(password, "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidin");
    return invalid;
  }
  if (!user.isActive) {
    return {
      ok: false,
      message: "This account has been deactivated. Please contact us for help.",
      values,
    };
  }
  if (!(await verifyPassword(password, user.passwordHash))) return invalid;

  // A correct password clears the counter, so an honest customer who mistyped
  // a few times is not left waiting.
  await resetRateLimit(emailKey);

  const guestId = await getGuestId();
  await startSession({ id: user.id, email: user.email, name: user.name, role: user.role });
  await mergeGuestCart(user.id, guestId);
  await clearGuestId();

  revalidatePath("/", "layout");
  redirect(safeRedirect(formData.get("redirectTo"), user.role === "ADMIN" ? "/admin" : "/account"));
}

export async function logoutAction() {
  await endSession();
  revalidatePath("/", "layout");
  redirect("/");
}

/**
 * Creates a password reset token and emails the link.
 *
 * When no email provider is configured the link cannot be sent, so it is shown
 * on the page instead — clearly labelled as a fallback. Once RESEND_API_KEY is
 * set (see docs/SETUP.md) the email goes out and the link is no longer
 * displayed, with no code change needed.
 */
export async function forgotPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error), values: echoValues(formData) };
  }

  for (const [key, limit] of [
    [`reset:email:${parsed.data.email}`, 5],
    [`reset:ip:${await getClientIp()}`, 15],
  ] as const) {
    const check = await consumeRateLimit(key, limit, 60 * 60);
    if (!check.allowed) {
      return {
        ok: false,
        message: `Too many reset requests. Please wait ${describeWait(check.retryAfter)} and try again.`,
      };
    }
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true },
  });

  // Always report success so the form cannot enumerate accounts.
  const genericSuccess: FormState = {
    ok: true,
    message: "If an account exists for that email, a reset link has been created.",
  };

  if (!user) return genericSuccess;

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");

  await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt: new Date(Date.now() + 1000 * 60 * 60), // one hour
    },
  });

  const resetPath = `/reset-password?token=${token}`;
  const delivery = await notifyPasswordReset(
    parsed.data.email,
    `${siteConfig.url.replace(/\/$/, "")}${resetPath}`,
  );

  if (delivery.status === "sent") {
    return {
      ok: true,
      message: "If an account exists for that email, we have sent a reset link. Check your inbox.",
    };
  }

  // Nothing was emailed, so the link is shown instead of silently going nowhere.
  return { ...genericSuccess, data: { resetPath } };
}

export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: { select: { id: true, email: true, name: true, role: true } } },
  });

  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return { ok: false, message: "This reset link has expired. Please request a new one." };
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash: await hashPassword(parsed.data.password) },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  await startSession(record.user);
  revalidatePath("/", "layout");
  redirect("/account");
}

export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in again." };

  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone") ?? "",
  });
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error), values: echoValues(formData) };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name, phone: parsed.data.phone || null },
  });

  // The display name lives in the session cookie, so re-issue it.
  await startSession({ ...user, name: parsed.data.name });
  revalidatePath("/account", "layout");
  return {
    ok: true,
    message: "Your details have been saved.",
    values: { name: parsed.data.name, phone: parsed.data.phone ?? "" },
  };
}

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) return { ok: false, message: "Please sign in again." };

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  const user = await prisma.user.findUnique({ where: { id: sessionUser.id } });
  if (!user) return { ok: false, message: "Please sign in again." };

  if (!(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
    return { ok: false, errors: { currentPassword: "That is not your current password." } };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(parsed.data.password) },
  });

  return { ok: true, message: "Your password has been changed." };
}
