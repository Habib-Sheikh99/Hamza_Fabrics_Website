import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { images } from "@/config/images";
import { cn } from "@/utils/cn";

interface Collection {
  key: "men" | "women";
  title: string;
  description: string;
  href: string;
  image: string;
  panelClasses: string;
  descriptionClasses: string;
}

const collections: Collection[] = [
  {
    key: "men",
    title: "Men\u2019s Fabrics",
    description: "Dependable fabrics for shirts, trousers and everyday tailoring.",
    href: "/products?gender=men",
    image: images.collections.men,
    panelClasses: "bg-accent-dark text-white",
    descriptionClasses: "text-white/80",
  },
  {
    key: "women",
    title: "Women\u2019s Fabrics",
    description: "Soft, flowing fabrics in refined shades for seasonal wardrobes.",
    href: "/products?gender=women",
    image: images.collections.women,
    panelClasses: "bg-primary text-foreground",
    descriptionClasses: "text-foreground/70",
  },
];

export function GenderCollections() {
  return (
    <Section>
      <Reveal>
        <SectionHeading
          eyebrow="Collections"
          title="Shop by Collection"
          description="Two curated collections, each chosen with its wearer in mind."
        />
      </Reveal>

      <ul className="mt-12 grid gap-6 sm:mt-14 md:grid-cols-2 lg:gap-8">
        {collections.map((collection, index) => (
          <li key={collection.key}>
            <Reveal delay={index * 120}>
              <Link href={collection.href} className="group block overflow-hidden rounded-sm">
                <div className="relative aspect-[4/3] overflow-hidden bg-primary">
                  <Image
                    src={collection.image}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </div>
                <div className={cn("flex items-center justify-between gap-4 p-6 sm:p-8", collection.panelClasses)}>
                  <div>
                    <h3 className="font-serif text-2xl font-medium sm:text-3xl">{collection.title}</h3>
                    <p className={cn("mt-2 text-sm leading-relaxed", collection.descriptionClasses)}>
                      {collection.description}
                    </p>
                  </div>
                  <ArrowRight
                    className="h-6 w-6 shrink-0 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            </Reveal>
          </li>
        ))}
      </ul>
    </Section>
  );
}
