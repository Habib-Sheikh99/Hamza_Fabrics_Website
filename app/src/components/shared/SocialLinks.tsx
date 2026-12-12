import { Facebook, Instagram, MessageCircle, type LucideIcon } from "lucide-react";
import { socialLinks, type SocialPlatform } from "@/config/contact";
import { cn } from "@/utils/cn";

const platformIcons: Record<SocialPlatform, LucideIcon> = {
  instagram: Instagram,
  facebook: Facebook,
  whatsapp: MessageCircle,
};

interface SocialLinksProps {
  className?: string;
}

export function SocialLinks({ className }: SocialLinksProps) {
  return (
    <ul className={cn("flex items-center gap-3", className)}>
      {socialLinks.map((link) => {
        const Icon = platformIcons[link.platform];

        return (
          <li key={link.platform}>
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${link.label} (opens in a new tab)`}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-foreground/15 text-foreground/80 transition-colors duration-300 hover:border-accent-dark hover:bg-accent-dark hover:text-white"
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
