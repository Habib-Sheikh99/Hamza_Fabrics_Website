import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { contentConfig } from "@/config/content";

export function WhyChooseUs() {
  return (
    <Section tone="sage">
      <Reveal>
        <SectionHeading
          eyebrow="Why Choose Us"
          title="Fabric You Can Rely On"
          description="What we aim to offer every wholesale customer."
        />
      </Reveal>

      <ul className="mt-12 grid gap-10 sm:mt-14 sm:grid-cols-2 lg:grid-cols-5 lg:gap-8">
        {contentConfig.strengths.map((strength, index) => {
          const Icon = strength.icon;

          return (
            <li key={strength.title}>
              <Reveal delay={index * 80} className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-background">
                  <Icon className="h-6 w-6 text-accent-dark" aria-hidden="true" />
                </div>
                <h3 className="mt-5 font-serif text-xl font-medium leading-snug">{strength.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-foreground/70">{strength.description}</p>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
