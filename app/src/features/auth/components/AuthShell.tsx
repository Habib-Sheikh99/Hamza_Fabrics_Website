import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";

interface AuthShellProps {
  eyebrow: string;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Centered card layout shared by login, register and password pages. */
export function AuthShell({ eyebrow, title, description, children, footer }: AuthShellProps) {
  return (
    <section className="py-14 sm:py-20">
      <Container>
        <div className="mx-auto w-full max-w-md">
          <p className="text-xs font-medium uppercase tracking-[0.28em] text-accent-dark">{eyebrow}</p>
          <h1 className="mt-3 font-serif text-4xl font-medium leading-tight">{title}</h1>
          {description ? <p className="mt-3 text-sm leading-relaxed text-foreground/70">{description}</p> : null}
          <div className="mt-8 rounded-sm border bg-surface p-6 sm:p-8">{children}</div>
          {footer ? <div className="mt-6 text-center text-sm text-foreground/70">{footer}</div> : null}
        </div>
      </Container>
    </section>
  );
}
