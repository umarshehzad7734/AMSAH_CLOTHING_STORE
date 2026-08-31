"use server";

import { prisma } from "@/lib/prisma";
import { contactSchema, fieldErrors, newsletterSchema } from "@/lib/validation";
import { echoValues, type FormState } from "@/lib/form-state";
import { consumeRateLimit, describeWait, getClientIp } from "@/lib/rate-limit";

export async function subscribeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = newsletterSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error), values: echoValues(formData) };
  }

  const signupCheck = await consumeRateLimit(`newsletter:ip:${await getClientIp()}`, 10, 60 * 60);
  if (!signupCheck.allowed) {
    return { ok: false, message: "Too many sign-ups from this connection. Please try again later." };
  }

  try {
    await prisma.newsletterSubscriber.upsert({
      where: { email: parsed.data.email },
      update: {},
      create: { email: parsed.data.email },
    });
  } catch {
    return { ok: false, message: "Something went wrong. Please try again in a moment." };
  }

  return { ok: true, message: "Thank you — you are on the list." };
}

/**
 * Stores a contact enquiry in the database, where an admin can read it.
 *
 * ⚠️ CONFIGURATION REQUIRED: no email provider is connected, so nothing is
 * emailed to the shop yet. Messages are visible in the admin dashboard.
 */
export async function contactAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone") ?? "",
    subject: formData.get("subject"),
    message: formData.get("message"),
  });
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error), values: echoValues(formData) };
  }

  const messageCheck = await consumeRateLimit(`contact:ip:${await getClientIp()}`, 8, 60 * 60);
  if (!messageCheck.allowed) {
    return {
      ok: false,
      message: `You have sent several messages already. Please wait ${describeWait(messageCheck.retryAfter)} before sending another.`,
      values: echoValues(formData),
    };
  }

  await prisma.contactMessage.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      subject: parsed.data.subject,
      message: parsed.data.message,
    },
  });

  return {
    ok: true,
    message: "Thank you for getting in touch. We usually reply within one working day.",
  };
}
