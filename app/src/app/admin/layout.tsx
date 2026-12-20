import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories & collections" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/customers", label: "Customers & wholesale" },
  { href: "/admin/settings", label: "Store settings" },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Real protection: non-admins never receive any admin UI. Every admin action and
  // database operation re-checks the role (see features/admin/actions.ts and RLS).
  await requireAdmin();

  return (
    <Container className="py-8 sm:py-10">
      <div className="grid gap-8 lg:grid-cols-[15rem_1fr]">
        <nav aria-label="Admin" className="h-fit rounded-sm bg-ink p-3 text-sm text-white lg:sticky lg:top-28">
          <p className="px-3 pb-2 pt-1 text-xs uppercase tracking-[0.24em] text-white/60">Admin</p>
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="block whitespace-nowrap rounded-sm px-3 py-2 transition-colors hover:bg-ink-soft"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </Container>
  );
}
