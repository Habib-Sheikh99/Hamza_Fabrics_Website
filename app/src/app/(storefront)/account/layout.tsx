import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const links = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/addresses", label: "Addresses" },
];

export default async function AccountLayout({ children }: { children: ReactNode }) {
  // Server-side gate (the middleware redirect is only a convenience).
  await requireUser("/account");

  return (
    <section className="py-10 sm:py-14">
      <Container>
        <nav aria-label="Account" className="mb-10 flex gap-6 overflow-x-auto border-b text-sm">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="-mb-px whitespace-nowrap border-b-2 border-transparent pb-3 font-medium text-foreground/70 transition-colors hover:border-accent-dark hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        {children}
      </Container>
    </section>
  );
}
