import type { Metadata } from "next";
import { ContactSection } from "@/components/home/ContactSection";
import { PageHeader } from "@/components/shared/PageHeader";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch for wholesale fabric pricing and availability. WhatsApp, phone and address details.",
};

export default function ContactPage() {
  return (
    <>
      <PageHeader
        eyebrow="Contact"
        title="Contact Us"
        description="Reach out for wholesale pricing, availability and any questions about our fabrics."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Contact Us" }]}
      />
      <ContactSection showHeading={false} />
    </>
  );
}
