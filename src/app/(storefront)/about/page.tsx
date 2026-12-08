import type { Metadata } from "next";
import { AboutSection } from "@/components/home/AboutSection";
import { ContactSection } from "@/components/home/ContactSection";
import { WhyChooseUs } from "@/components/home/WhyChooseUs";
import { PageHeader } from "@/components/shared/PageHeader";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about our fabric business, our product selection and our commitment to quality.",
};

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About Us"
        title="Our Story"
        description="A wholesale fabric business focused on dependable quality and a thoughtful selection."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "About Us" }]}
      />
      <AboutSection showLink={false} />
      <WhyChooseUs />
      <ContactSection />
    </>
  );
}
