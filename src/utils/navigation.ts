/**
 * Whether a navigation link should be shown as the current page.
 * Links that carry a query string or hash (e.g. "/products?gender=men")
 * are never marked active, since they share a pathname with other links.
 */
export function isActivePath(pathname: string, href: string): boolean {
  if (href.includes("?") || href.includes("#")) {
    return false;
  }

  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
