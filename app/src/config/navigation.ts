export interface NavItem {
  label: string;
  /** Shorter label used in the desktop navigation bar, where space is tighter. */
  shortLabel?: string;
  href: string;
}

/** Used by the desktop navigation and the mobile sidebar. */
export const mainNavigation: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "All Products", shortLabel: "Products", href: "/products" },
  { label: "Men's Collection", shortLabel: "Men", href: "/products?gender=men" },
  { label: "Women's Collection", shortLabel: "Women", href: "/products?gender=women" },
  { label: "Fabric Categories", shortLabel: "Categories", href: "/#categories" },
  { label: "About Us", shortLabel: "About", href: "/about" },
  { label: "Contact Us", shortLabel: "Contact", href: "/contact" },
];

/** Used by the footer "Explore" column. */
export const footerNavigation: NavItem[] = mainNavigation;
