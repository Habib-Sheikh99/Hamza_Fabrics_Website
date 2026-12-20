import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CategoryCard } from "@/features/catalog/components/CategoryCard";
import { getCategories } from "@/features/catalog/services/catalogService";

export async function CategoriesSection() {
  const categories = await getCategories();

  return (
    <Section id="categories" tone="muted">
      <Reveal>
        <SectionHeading
          eyebrow="Fabric Categories"
          title="Browse by Fabric"
          description="Explore our fabrics by type to find the right feel for your next collection."
        />
      </Reveal>

      <Reveal className="mt-12 sm:mt-14">
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5 lg:gap-5">
          {categories.map((category) => (
            <li key={category.slug}>
              <CategoryCard category={category} />
            </li>
          ))}
        </ul>
      </Reveal>
    </Section>
  );
}
