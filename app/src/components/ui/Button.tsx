import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/utils/cn";

type ButtonVariant = "primary" | "secondary" | "outline" | "light" | "outlineLight" | "whatsapp";
type ButtonSize = "md" | "lg";

interface ButtonBaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

type ButtonAsLinkProps = ButtonBaseProps & {
  href: string;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof ButtonBaseProps | "href">;

type ButtonAsButtonProps = ButtonBaseProps & {
  href?: undefined;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof ButtonBaseProps>;

export type ButtonProps = ButtonAsLinkProps | ButtonAsButtonProps;

const baseClasses =
  "inline-flex items-center justify-center gap-2 rounded-sm font-medium tracking-wide transition-colors duration-300 disabled:pointer-events-none disabled:opacity-50";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-accent-dark text-white hover:bg-foreground",
  secondary: "bg-primary text-foreground hover:bg-secondary",
  outline:
    "border border-foreground/25 text-foreground hover:border-foreground hover:bg-foreground hover:text-white",
  light: "bg-white text-foreground hover:bg-primary",
  outlineLight: "border border-white/70 text-white hover:bg-white hover:text-foreground",
  whatsapp: "bg-[#2E7D54] text-white hover:bg-[#256645]",
};

const sizeClasses: Record<ButtonSize, string> = {
  md: "px-6 py-3 text-sm",
  lg: "px-8 py-4 text-base",
};

const HTTP_URL = /^https?:\/\//;
const NON_ROUTE_URL = /^(https?:\/\/|tel:|mailto:)/;

/** A button that renders as a Next.js link, an external link, or a <button>. */
export function Button(props: ButtonProps) {
  if (props.href !== undefined) {
    const { variant = "primary", size = "md", className, children, href, ...anchorProps } = props;
    const classes = cn(baseClasses, variantClasses[variant], sizeClasses[size], className);

    if (NON_ROUTE_URL.test(href)) {
      const opensNewTab = HTTP_URL.test(href);

      return (
        <a
          href={href}
          className={classes}
          {...(opensNewTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          {...anchorProps}
        >
          {children}
          {opensNewTab ? <span className="sr-only">(opens in a new tab)</span> : null}
        </a>
      );
    }

    return (
      <Link href={href} className={classes} {...anchorProps}>
        {children}
      </Link>
    );
  }

  const { variant = "primary", size = "md", className, children, type = "button", ...buttonProps } = props;

  return (
    <button
      type={type}
      className={cn(baseClasses, variantClasses[variant], sizeClasses[size], className)}
      {...buttonProps}
    >
      {children}
    </button>
  );
}
