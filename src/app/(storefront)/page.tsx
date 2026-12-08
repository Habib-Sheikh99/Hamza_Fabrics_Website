import { AboutSection } from "@/components/home/AboutSection";
import { CategoriesSection } from "@/components/home/CategoriesSection";
import { ContactSection } from "@/components/home/ContactSection";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { GenderCollections } from "@/components/home/GenderCollections";
import { Hero } from "@/components/home/Hero";
import { WhyChooseUs } from "@/components/home/WhyChooseUs";

export default function HomePage() {
  return (
    <>
      <Hero />
      <FeaturedProducts />
      <CategoriesSection />
      <GenderCollections />
      <WhyChooseUs />
      <AboutSection />
      <ContactSection />
    </>
  );
}
