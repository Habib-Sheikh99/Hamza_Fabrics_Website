import Link from "next/link";
import { siteConfig } from "@/config/site";

interface LogoProps {
  className?: string;
  onClick?: () => void;
}

/** Text wordmark. Replace with an image from /public/images/brand when available. */
export function Logo({ className, onClick }: LogoProps) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className={className ?? "inline-flex flex-col leading-none"}
      aria-label={`${siteConfig.name}, home`}
    >
      <span className="font-serif text-2xl font-semibold tracking-wide lg:text-[1.75rem]">
        {siteConfig.logoPrimary}
      </span>
      <span className="mt-1 text-[0.6rem] font-medium uppercase tracking-[0.42em] text-accent-dark">
        {siteConfig.logoSecondary}
      </span>
    </Link>
  );
}
