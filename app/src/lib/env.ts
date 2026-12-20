/**
 * Centralised access to environment variables.
 * NEXT_PUBLIC_* values must be referenced literally so Next.js can inline them.
 */
export const env = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  // PLACEHOLDER: replace via .env.local with the real business number (digits only).
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "0000000000",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabasePublishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
} as const;

export function isSupabaseConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabasePublishableKey);
}

/** Throws a clear (non-secret) error when Supabase variables are missing. */
export function requireSupabaseEnv(): { url: string; key: string } {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    );
  }
  return { url: env.supabaseUrl, key: env.supabasePublishableKey };
}
