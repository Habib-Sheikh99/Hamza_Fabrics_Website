import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseEnv } from "@/lib/env";

/**
 * Cookie-less, anonymous Supabase client for public catalogue reads
 * (published products, categories). Because it carries no user session it can be
 * used in statically generated pages, the sitemap and generateStaticParams.
 * RLS still limits it to what an anonymous visitor may see.
 */
export function createPublicClient() {
  const { url, key } = requireSupabaseEnv();
  return createSupabaseClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
