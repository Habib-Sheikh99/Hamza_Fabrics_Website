# Architecture

## Principles

- **Presentation is separate from data.** Components only receive typed objects (`Product`, `Category`). They never import the raw data files.
- **One data access layer.** `features/catalog/services/catalogService.ts` is the only module that reads product data. Its functions are async and return plain objects.
- **Business details are configuration.** Name, contact details, navigation, copy and image paths live in `src/config/`. No component hardcodes them, including the WhatsApp number.
- **Server Components by default.** Client components exist only where state or browser APIs are needed: `Header`, `MobileSidebar`, `HeaderActions`, `BackToTop`, `Reveal`, `ProductGallery`, `WholesalePanel`, and `error.tsx`.

## Layers

```text
app/ (routes)  ->  components/ + features/catalog/components  ->  features/catalog/services  ->  data/
                                   ^
                              config/ (site, contact, navigation, content, images)
```

## Catalog flow

- Pages call service functions (`getProducts`, `getProductBySlug`, `getCategories`, ...).
- `/products` reads filters from the URL (`?q=&category=&gender=`) via `parseProductFilters`, and filter links are built with `buildProductsHref`. The search box is a plain GET form, so the URL is the single source of truth and everything works without client-side JS.
- A "men" or "women" filter also includes `unisex` products.

## WhatsApp inquiry

1. `WholesalePanel` (client) tracks the selected color.
2. `buildProductInquiryMessage` builds the plain-text message from the real product fields.
3. `buildWhatsAppUrl(number, message)` strips the number to digits and applies `encodeURIComponent`.
4. The number comes from `NEXT_PUBLIC_WHATSAPP_NUMBER` through `lib/env.ts` and `config/contact.ts`.

## Moving to PostgreSQL + Prisma

Only `catalogService.ts` needs to change:

1. Model `Product`, `Category`, `ProductColor`, `ProductImage` and `ProductSpecification` in `schema.prisma`, mirroring `features/catalog/types`.
2. Replace the in-memory filtering in each service function with Prisma queries and map the results to the existing `Product` and `Category` types.
3. Delete `data/products.ts` and `data/categories.ts` (or keep them as a seed script).
4. Keep `generateStaticParams` or switch pages to on-demand rendering as the catalog grows.

Because the services already return Promises of plain typed objects, the pages and components are unchanged.

## Navigation

`config/navigation.ts` drives the desktop bar, the mobile sidebar and the footer. The sidebar locks body scroll while open (`hooks/useLockBodyScroll`), closes on Escape, overlay click, close button and link selection, and is rendered outside `<header>` so the header's backdrop blur does not break its fixed positioning.

## Images

All paths are centralised in `config/images.ts`. Placeholder SVGs are served unoptimised by Next.js automatically. Real `.jpg`/`.png`/`.webp` files go through the Next.js image optimiser (AVIF/WebP enabled in `next.config.ts`). For remote images, add the host to `images.remotePatterns`.
