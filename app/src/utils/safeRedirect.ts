/**
 * Only allows same-site relative paths for post-login redirects
 * (blocks open redirects such as "//evil.com" or "https://evil.com").
 */
export function safeNextPath(value: string | null | undefined, fallback = "/account"): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}
