import type { ReactNode } from "react";
import { cn } from "@/utils/cn";
import { Container } from "./Container";

type SectionTone = "default" | "muted" | "sage";

interface SectionProps {
  id?: string;
  tone?: SectionTone;
  className?: string;
  children: ReactNode;
}

const toneClasses: Record<SectionTone, string> = {
  default: "bg-background",
  muted: "bg-primary/35",
  sage: "bg-secondary/45",
};

export function Section({ id, tone = "default", className, children }: SectionProps) {
  return (
    <section id={id} className={cn("py-16 sm:py-20 lg:py-28", toneClasses[tone], className)}>
      <Container>{children}</Container>
    </section>
  );
}
