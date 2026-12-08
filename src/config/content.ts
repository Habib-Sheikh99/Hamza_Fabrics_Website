import { Boxes, Gem, Handshake, Palette, Smile, type LucideIcon } from "lucide-react";
import { siteConfig } from "./site";

export interface Strength {
  title: string;
  description: string;
  icon: LucideIcon;
}

interface Cta {
  label: string;
  href: string;
}

interface ContentConfig {
  hero: { heading: string; description: string; primaryCta: Cta; secondaryCta: Cta };
  strengths: Strength[];
  about: { eyebrow: string; heading: string; paragraphs: string[] };
}

/** Homepage and About page copy. PLACEHOLDER text: replace with verified content. */
export const contentConfig: ContentConfig = {
  hero: {
    heading: siteConfig.tagline,
    description:
      "Discover quality fabrics, timeless colors, and carefully selected collections designed to bring every vision to life.",
    primaryCta: { label: "Explore Collection", href: "/products" },
    secondaryCta: { label: "Contact Us", href: "/contact" },
  },
  strengths: [
    {
      title: "Quality Fabric Selection",
      description: "Fabrics chosen with care for feel, finish, and consistency.",
      icon: Gem,
    },
    {
      title: "Wide Range of Colors",
      description: "A broad palette of plain shades, from timeless neutrals to deeper tones.",
      icon: Palette,
    },
    {
      title: "Wholesale Availability",
      description: "Built for wholesale buyers. Get in touch to discuss your requirements.",
      icon: Boxes,
    },
    {
      title: "Reliable Business Relationships",
      description: "Long-term partnerships built on clear communication and fair dealing.",
      icon: Handshake,
    },
    {
      title: "Customer Satisfaction",
      description: "We listen first, then help you find the right fabric for the job.",
      icon: Smile,
    },
  ],
  about: {
    eyebrow: "About Us",
    heading: "Experience You Can Feel in Every Fabric",
    paragraphs: [
      `${siteConfig.name} is a clothing and fabric wholesale business serving buyers who value dependable quality and a thoughtful selection of fabrics.`,
      "With [number] years of experience in the fabric trade, we focus on a considered range of plain fabrics in colors that work season after season.",
      "[Replace this paragraph with your verified business story, specialties, and commitment to quality.]",
    ],
  },
};
