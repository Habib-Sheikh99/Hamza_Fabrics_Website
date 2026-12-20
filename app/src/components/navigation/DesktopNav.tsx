import Link from "next/link";
import type { NavItem } from "@/config/navigation";
import { cn } from "@/utils/cn";
import { isActivePath } from "@/utils/navigation";

interface DesktopNavProps {
  items: NavItem[];
  pathname: string;
}

export function DesktopNav({ items, pathname }: DesktopNavProps) {
  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul className="flex items-center gap-6 xl:gap-9">
        {items.map((item) => {
          const isActive = isActivePath(pathname, item.href);

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative py-2 text-sm tracking-wide transition-colors duration-300 after:absolute after:-bottom-0.5 after:left-0 after:h-px after:w-full after:origin-left after:bg-accent-dark after:transition-transform after:duration-300 hover:text-accent-dark hover:after:scale-x-100",
                  isActive ? "font-medium text-accent-dark after:scale-x-100" : "text-foreground/80 after:scale-x-0",
                )}
              >
                {item.shortLabel ?? item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
