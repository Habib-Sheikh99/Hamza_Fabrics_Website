import { Container } from "@/components/ui/Container";
import { Breadcrumbs, type BreadcrumbItem } from "./Breadcrumbs";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
}

/** Title band shown at the top of inner pages. Renders the page's <h1>. */
export function PageHeader({ eyebrow, title, description, breadcrumbs }: PageHeaderProps) {
  return (
    <div className="border-b bg-primary/35 py-12 sm:py-16">
      <Container>
        {breadcrumbs ? <Breadcrumbs items={breadcrumbs} className="mb-6" /> : null}
        {eyebrow ? (
          <p className="text-xs font-medium uppercase tracking-[0.28em] text-accent-dark">{eyebrow}</p>
        ) : null}
        <h1 className="mt-3 font-serif text-4xl font-medium leading-tight sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-foreground/70 sm:text-lg">
            {description}
          </p>
        ) : null}
      </Container>
    </div>
  );
}
