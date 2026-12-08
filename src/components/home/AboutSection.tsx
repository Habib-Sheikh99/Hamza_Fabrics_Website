import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { contentConfig } from "@/config/content";
import { images } from "@/config/images";

interface AboutSectionProps {
  /** Show the "Learn more" link (hide it on the About page itself). */
  showLink?: boolean;
}

export function AboutSection({ showLink = true }: AboutSectionProps) {
  const { eyebrow, heading, paragraphs } = contentConfig.about;

  return (
    <Section>
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <Reveal>
          <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-primary">
            <Image
              src={images.about}
              alt="Folded fabrics in soft, neutral tones"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </Reveal>

        <Reveal delay={120}>
          <p className="text-xs font-medium uppercase tracking-[0.28em] text-accent-dark">{eyebrow}</p>
          <h2 className="mt-3 font-serif text-3xl font-medium leading-tight sm:text-4xl lg:text-5xl">
            {heading}
          </h2>
          <div className="mt-6 space-y-4 text-base leading-relaxed text-foreground/75 sm:text-lg">
            {paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          {showLink ? (
            <Button href="/about" variant="outline" className="mt-8">
              Learn More About Us
            </Button>
          ) : null}
        </Reveal>
      </div>
    </Section>
  );
}
