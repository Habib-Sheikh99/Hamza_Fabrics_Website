import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";
import { safeNextPath } from "@/utils/safeRedirect";

/** Verified user from Supabase Auth (validates the token with the Auth server). */
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/** The signed-in user's profile row (role, wholesale status, ...). Read through RLS. */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const user = await getCurrentUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, phone, role, wholesale_status, is_active, created_at")
    .eq("id", user.id)
    .maybeSingle();

  return (data as Profile | null) ?? null;
});

/** Redirects to /login when signed out. Returns the user and profile otherwise. */
export async function requireUser(nextPath = "/account") {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(safeNextPath(nextPath))}`);

  const profile = await getCurrentProfile();
  if (!profile || !profile.is_active) redirect("/login?error=inactive");

  return { user, profile };
}

/** Server-side admin gate. Non-admins get a 404-style redirect, never the admin UI. */
export async function requireAdmin() {
  const { user, profile } = await requireUser("/admin");
  if (profile.role !== "admin") redirect("/");
  return { user, profile };
}

export function isWholesale(profile: Profile | null): boolean {
  return profile?.wholesale_status === "approved";
}
