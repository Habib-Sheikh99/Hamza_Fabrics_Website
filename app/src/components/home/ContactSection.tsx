import { Phone } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ContactDetails } from "@/components/shared/ContactDetails";
import { SocialLinks } from "@/components/shared/SocialLinks";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import { contactConfig } from "@/config/contact";

interface ContactSectionProps {
  /** Hide the heading when the page already shows its own title. */
  showHeading?: boolean;
}

export function ContactSection({ showHeading = true }: ContactSectionProps) {
  return (
    <Section id="contact" tone="muted">
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
        <Reveal>
          {showHeading ? (
            <SectionHeading
              align="left"
              eyebrow="Contact"
              title="Let's Talk Fabric"
              description="Tell us what you're looking for and we'll help with wholesale pricing and availability."
            />
          ) : (
            <p className="max-w-xl text-base leading-relaxed text-foreground/75 sm:text-lg">
              Tell us what you&rsquo;re looking for and we&rsquo;ll help with wholesale pricing and
              availability. WhatsApp is the fastest way to reach us.
            </p>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <WhatsAppButton size="lg" />
            <Button href={contactConfig.phone.href} variant="outline" size="lg">
              <Phone className="h-5 w-5" aria-hidden="true" />
              Call Us
            </Button>
          </div>

          <div className="mt-10">
            <p className="text-xs font-medium uppercase tracking-[0.28em] text-accent-dark">Follow us</p>
            <SocialLinks className="mt-4" />
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div className="rounded-sm border bg-background p-8 sm:p-10">
            <ContactDetails />
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
