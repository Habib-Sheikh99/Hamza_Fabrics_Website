"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import { fail, type ActionResult } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/utils/safeRedirect";
import {
  fieldErrorsFrom,
  forgotPasswordSchema,
  loginSchema,
  profileSchema,
  registerSchema,
  resetPasswordSchema,
} from "./schemas";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

async function getOrigin(): Promise<string> {
  const origin = (await headers()).get("origin");
  return origin ?? env.siteUrl;
}

export async function registerAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = registerSchema.safeParse({
    fullName: text(formData, "fullName"),
    email: text(formData, "email"),
    phone: text(formData, "phone"),
    password: text(formData, "password"),
    confirmPassword: text(formData, "confirmPassword"),
  });
  if (!parsed.success) return fail("Please correct the highlighted fields.", fieldErrorsFrom(parsed.error));

  const next = safeNextPath(text(formData, "next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      // Stored in user metadata; the database trigger copies ONLY name and phone into the profile.
      data: { full_name: parsed.data.fullName, phone: parsed.data.phone },
      emailRedirectTo: `${await getOrigin()}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    logger.warn(`auth: sign-up failed: ${error.message}`);
    return fail("We couldn't create your account. Please check your details and try again.");
  }

  // Signed in immediately (e-mail confirmation turned off in Supabase).
  if (data.session) redirect(next);

  return {
    ok: true,
    message: "Account created. Please check your email and click the confirmation link to sign in.",
  };
}

export async function loginAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    email: text(formData, "email"),
    password: text(formData, "password"),
  });
  if (!parsed.success) return fail("Please correct the highlighted fields.", fieldErrorsFrom(parsed.error));

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // Deliberately vague: never reveal whether an email exists.
    const unconfirmed = error.message.toLowerCase().includes("confirm");
    return fail(
      unconfirmed
        ? "Please confirm your email address first. Check your inbox for the confirmation link."
        : "Incorrect email or password.",
    );
  }

  redirect(safeNextPath(text(formData, "next")));
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function forgotPasswordAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse({ email: text(formData, "email") });
  if (!parsed.success) return fail("Enter a valid email address.", fieldErrorsFrom(parsed.error));

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await getOrigin()}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
  });
  if (error) logger.warn(`auth: password reset request failed: ${error.message}`);

  // Same answer whether or not the account exists.
  return {
    ok: true,
    message: "If an account exists for that email, a password reset link is on its way.",
  };
}

export async function resetPasswordAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse({
    password: text(formData, "password"),
    confirmPassword: text(formData, "confirmPassword"),
  });
  if (!parsed.success) return fail("Please correct the highlighted fields.", fieldErrorsFrom(parsed.error));

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("This reset link has expired. Please request a new one.");

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    logger.warn(`auth: password update failed: ${error.message}`);
    return fail("We couldn't update your password. Please request a new reset link.");
  }

  redirect("/account?password=updated");
}

export async function updateProfileAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = profileSchema.safeParse({
    fullName: text(formData, "fullName"),
    phone: text(formData, "phone"),
  });
  if (!parsed.success) return fail("Please correct the highlighted fields.", fieldErrorsFrom(parsed.error));

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Please sign in again.");

  // RLS + column grants: customers can only ever update full_name and phone on their own row.
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone })
    .eq("id", user.id);
  if (error) {
    logger.error(`profile: update failed: ${error.message}`);
    return fail("We couldn't save your details. Please try again.");
  }

  return { ok: true, message: "Your details have been saved." };
}
