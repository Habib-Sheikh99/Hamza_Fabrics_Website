import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { contentConfig } from "@/config/content";
import { images } from "@/config/images";
import { siteConfig } from "@/config/site";

export function Hero() {
  const { heading, description, primaryCta, secondaryCta } = contentConfig.hero;

  return (
    <section className="relative isolate flex min-h-[calc(100svh-4rem)] items-center overflow-hidden lg:min-h-[calc(100svh-5rem)]">
      <Image
        src={images.hero}
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover"
      />
      {/* Overlay keeps white text readable on any replacement photograph. */}
      <div className="absolute inset-0 -z-10 bg-foreground/50" aria-hidden="true" />

      <Container className="py-20">
        <div className="max-w-2xl text-white">
          <p
            className="animate-fade-up text-sm font-medium uppercase tracking-[0.4em] text-white/85 sm:text-base"
          >
            {siteConfig.name}
          </p>
          <h1
            className="animate-fade-up mt-6 font-serif text-5xl font-medium leading-[1.05] sm:text-6xl lg:text-7xl"
            style={{ animationDelay: "120ms" }}
          >
            {heading}
          </h1>
          <p
            className="animate-fade-up mt-6 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg"
            style={{ animationDelay: "240ms" }}
          >
            {description}
          </p>
          <div
            className="animate-fade-up mt-10 flex flex-col gap-3 sm:flex-row"
            style={{ animationDelay: "360ms" }}
          >
            <Button href={primaryCta.href} variant="light" size="lg">
              {primaryCta.label}
            </Button>
            <Button href={secondaryCta.href} variant="outlineLight" size="lg">
              {secondaryCta.label}
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
