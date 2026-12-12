import { env } from "@/lib/env";
import { buildWhatsAppUrl } from "@/utils/whatsapp";

export type SocialPlatform = "instagram" | "facebook" | "whatsapp";

export interface SocialLink {
  platform: SocialPlatform;
  label: string;
  href: string;
}

export interface BusinessHours {
  days: string;
  time: string;
}

interface ContactConfig {
  whatsappNumber: string;
  whatsappDefaultMessage: string;
  phone: { display: string; href: string };
  email: string;
  address: string[];
  hours: BusinessHours[];
}

/** PLACEHOLDER values: replace with verified business information. */
export const contactConfig: ContactConfig = {
  whatsappNumber: env.whatsappNumber,
  whatsappDefaultMessage: "Hello! I would like to know more about your fabrics.",
  phone: { display: "+00 000 0000000", href: "tel:+000000000000" },
  email: "info@example.com",
  address: ["[Shop or warehouse address]", "[City, Country]"],
  hours: [
    { days: "Monday – Saturday", time: "[Opening – closing time]" },
    { days: "Sunday", time: "[Closed or hours]" },
  ],
};

/** PLACEHOLDER: replace the Instagram and Facebook URLs with the real profiles. */
export const socialLinks: SocialLink[] = [
  { platform: "instagram", label: "Instagram", href: "https://www.instagram.com/" },
  { platform: "facebook", label: "Facebook", href: "https://www.facebook.com/" },
  {
    platform: "whatsapp",
    label: "WhatsApp",
    href: buildWhatsAppUrl(env.whatsappNumber, "Hello! I would like to know more about your fabrics."),
  },
];
