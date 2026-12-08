import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { ContactDetails } from "@/components/shared/ContactDetails";
import { Logo } from "@/components/shared/Logo";
import { SocialLinks } from "@/components/shared/SocialLinks";
import { footerNavigation } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { getCategories } from "@/features/catalog/services/catalogService";

interface FooterColumnProps {
  title: string;
  children: ReactNode;
}

function FooterColumn({ title, children }: FooterColumnProps) {
  return (
    <div>
      <h2 className="text-xs font-medium uppercase tracking-[0.24em] text-accent-dark">{title}</h2>
      <div className="mt-5">{children}</div>
    </div>
  );
}

const footerLinkClasses = "text-sm text-foreground/75 transition-colors hover:text-accent-dark";

export async function Footer() {
  const categories = await getCategories();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t bg-primary/50">
      <Container className="grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-foreground/70">{siteConfig.description}</p>
          <SocialLinks className="mt-6" />
        </div>

        <FooterColumn title="Explore">
          <ul className="space-y-3">
            {footerNavigation.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={footerLinkClasses}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </FooterColumn>

        <FooterColumn title="Fabric Categories">
          <ul className="space-y-3">
            {categories.map((category) => (
              <li key={category.slug}>
                <Link href={`/categories/${category.slug}`} className={footerLinkClasses}>
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </FooterColumn>

        <FooterColumn title="Contact">
          <ContactDetails include={["phone", "email", "address"]} />
        </FooterColumn>
      </Container>

      <div className="border-t border-foreground/10">
        <Container className="py-6 text-xs text-foreground/60">
          <p>
            &copy; {year} {siteConfig.name}. All rights reserved.
          </p>
        </Container>
      </div>
    </footer>
  );
}
