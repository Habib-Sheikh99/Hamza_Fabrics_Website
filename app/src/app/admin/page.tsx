import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatPkr } from "@/utils/money";

interface Stats {
  total_orders: number;
  total_revenue: number;
  pending_orders: number;
  completed_orders: number;
  total_customers: number;
  low_stock_variants: number;
  pending_wholesale: number;
}

export default async function AdminDashboardPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_dashboard_stats");
  const stats = (data ?? null) as Stats | null;

  const cards = stats
    ? [
        { label: "Total orders", value: String(stats.total_orders), href: "/admin/orders" },
        { label: "Revenue (paid orders)", value: formatPkr(Number(stats.total_revenue)), href: "/admin/orders" },
        { label: "Pending orders", value: String(stats.pending_orders), href: "/admin/orders?status=pending" },
        { label: "Completed orders", value: String(stats.completed_orders), href: "/admin/orders?status=delivered" },
        { label: "Customers", value: String(stats.total_customers), href: "/admin/customers" },
        { label: "Low-stock colours", value: String(stats.low_stock_variants), href: "/admin/products" },
        { label: "Wholesale applications waiting", value: String(stats.pending_wholesale), href: "/admin/customers" },
      ]
    : [];

  return (
    <div>
      <h1 className="font-serif text-4xl font-medium">Dashboard</h1>
      {error || !stats ? (
        <p role="alert" className="mt-6 rounded-sm border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          Statistics couldn&rsquo;t be loaded. Check that all database migrations have been run.
        </p>
      ) : (
        <dl className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className="rounded-sm border bg-surface p-5 transition-colors hover:border-accent-dark"
            >
              <dt className="text-sm text-foreground/70">{card.label}</dt>
              <dd className="mt-2 font-serif text-3xl font-medium">{card.value}</dd>
            </Link>
          ))}
        </dl>
      )}
    </div>
  );
}
