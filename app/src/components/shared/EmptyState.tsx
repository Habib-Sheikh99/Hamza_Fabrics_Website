import { SearchX, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  children?: ReactNode;
}

export function EmptyState({ title, description, icon: Icon = SearchX, children }: EmptyStateProps) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary">
        <Icon className="h-6 w-6 text-accent-dark" aria-hidden="true" />
      </div>
      <h2 className="mt-6 font-serif text-2xl font-medium">{title}</h2>
      <p className="mt-2 text-foreground/70">{description}</p>
      {children ? <div className="mt-6">{children}</div> : null}
    </div>
  );
}
