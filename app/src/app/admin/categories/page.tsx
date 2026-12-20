import type { Metadata } from "next";
import { deleteTaxonomyAction } from "@/features/admin/actions";
import { TaxonomyForm } from "@/features/admin/components/AdminForms";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Categories & collections" };

interface Item {
  id: string;
  name: string;
  slug: string;
  description: string;
}

function Section({ kind, title, items }: { kind: "categories" | "collections"; title: string; items: Item[] }) {
  return (
    <section className="rounded-sm border bg-surface p-6 sm:p-8">
      <h2 className="font-serif text-2xl font-medium">{title}</h2>
      <div className="mt-6 space-y-6 divide-y">
        {items.map((item) => (
          <div key={item.id} className="pt-6 first:pt-0">
            <TaxonomyForm kind={kind} item={item} />
            <form action={deleteTaxonomyAction} className="mt-2">
              <input type="hidden" name="kind" value={kind} />
              <input type="hidden" name="id" value={item.id} />
              <button type="submit" className="text-xs text-foreground/60 underline-offset-4 hover:text-danger hover:underline">
                Delete
              </button>
            </form>
          </div>
        ))}
        <div className="pt-6 first:pt-0">
          <h3 className="mb-3 text-sm font-medium">Add new</h3>
          <TaxonomyForm kind={kind} />
        </div>
      </div>
    </section>
  );
}

export default async function AdminCategoriesPage() {
  const supabase = await createClient();
  const [{ data: categories }, { data: collections }] = await Promise.all([
    supabase.from("categories").select("id, name, slug, description").order("sort_order").order("name"),
    supabase.from("collections").select("id, name, slug, description").order("sort_order").order("name"),
  ]);

  return (
    <div className="max-w-3xl space-y-10">
      <h1 className="font-serif text-4xl font-medium">Categories &amp; collections</h1>
      <Section kind="categories" title="Categories" items={(categories ?? []) as Item[]} />
      <Section kind="collections" title="Collections" items={(collections ?? []) as Item[]} />
    </div>
  );
}
