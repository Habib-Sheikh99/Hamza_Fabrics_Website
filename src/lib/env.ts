/**
 * Centralised access to environment variables.
 * NEXT_PUBLIC_* values must be referenced literally so Next.js can inline them.
 */
export const env = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  // PLACEHOLDER: replace via .env.local with the real business number (digits only).
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "0000000000",
} as const;
