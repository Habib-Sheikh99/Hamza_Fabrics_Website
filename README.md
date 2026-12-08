# Hamza Fabrics: Wholesale Fabric Website

A minimalist, responsive storefront for a clothing and fabric wholesale business. Customers browse fabrics, open a product page, and send a pre-filled **WhatsApp wholesale inquiry**. There is no checkout, cart or backend yet.

**Stack:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide React.

## Getting started

Requires Node.js 18.18 or newer (Node 20+ recommended).

```bash
npm install
cp .env.example .env.local    # Windows (cmd): copy .env.example .env.local
npm run dev                   # http://localhost:3000
```

Other scripts:

| Command | Purpose |
| --- | --- |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check without emitting |

`next/font/google` downloads Cormorant Garamond and Inter at build time, so the first build needs internet access.

## Dependencies

Runtime: `next`, `react`, `react-dom`, `lucide-react` (pinned to 0.468.x, because later versions removed the Instagram/Facebook icons used in `SocialLinks`).

Dev: `typescript`, `tailwindcss`, `@tailwindcss/postcss`, `eslint`, `eslint-config-next`, `@eslint/eslintrc`, `@types/node`, `@types/react`, `@types/react-dom`.

## Folder structure

```text
src/
  app/                    Routes, layouts, metadata
    (storefront)/         Home, /about, /contact, /products, /products/[slug], /categories/[slug]
    layout.tsx            Root layout: header, footer, fonts, SEO defaults
    not-found.tsx, error.tsx, sitemap.ts, robots.ts, icon.svg
  components/
    ui/                   Button, Container, Section, SectionHeading, Reveal
    layout/               Header, Footer
    navigation/           DesktopNav, MobileSidebar, HeaderActions (cart/profile placeholders)
    shared/               Logo, WhatsAppButton, SocialLinks, ContactDetails, Breadcrumbs, PageHeader, EmptyState, BackToTop
    home/                 Homepage sections (Hero, FeaturedProducts, ...)
  features/catalog/       Everything about products and categories
    types/                Product, Category, ... interfaces
    data/                 SAMPLE products and categories
    services/             catalogService (data access), productInquiry (WhatsApp message)
    schemas/              URL filter parsing
    components/           ProductCard, ProductGallery, WholesalePanel, ...
  config/                 site.ts, navigation.ts, contact.ts, content.ts, images.ts
  lib/                    env.ts, logger.ts
  hooks/, utils/, types/  Shared helpers
public/images/            Placeholder SVG artwork (banners, categories, products)
docs/architecture.md      Design notes and the path to a real backend
```

## Placeholders to replace with real business information

| What | Where |
| --- | --- |
| **WhatsApp number** (digits only, with country code) | `.env.local` -> `NEXT_PUBLIC_WHATSAPP_NUMBER` |
| Site URL | `.env.local` -> `NEXT_PUBLIC_SITE_URL` |
| Business name, tagline, description, currency | `src/config/site.ts` |
| Phone, email, address, business hours | `src/config/contact.ts` |
| Instagram / Facebook URLs | `src/config/contact.ts` (`socialLinks`) |
| About text (contains `[number]` and bracketed notes) | `src/config/content.ts` |
| "Why choose us" wording | `src/config/content.ts` |
| Products, descriptions, specifications | `src/features/catalog/data/products.ts` |
| Categories | `src/features/catalog/data/categories.ts` |
| All images (currently SVG textures) | `public/images/**`, paths in `src/config/images.ts` |
| Logo (currently a text wordmark) | `src/components/shared/Logo.tsx` |
| Favicon | `src/app/icon.svg` |
| Navigation links | `src/config/navigation.ts` |
| Cart and profile popovers (placeholder text only) | `src/components/navigation/HeaderActions.tsx` |

The sample products' specifications are generic, and "Width & Weight" says "Available on request". No prices, minimum quantities or stock levels are invented. A product shows a price only if you add `price` to it.

## Adding a product

1. Open `src/features/catalog/data/products.ts`.
2. Add a new object to the `products` array with a unique `id` and `slug`.
3. Set `category` to an existing category slug.
4. Set `gender` to `"men"`, `"women"` or `"unisex"` (unisex products appear in both collections).
5. For real photos, put files in `public/images/products/` and list them in `images` as `{ src: "/images/products/your-file.jpg", alt: "..." }`. The sample entries use the `swatches(...)` helper, which you can drop.
6. Set `featured: true` to show it on the homepage (the first 4 featured products are shown).

## Adding a category

1. Add the image to `public/images/categories/` and register it in `src/config/images.ts`.
2. Add an entry to `src/features/catalog/data/categories.ts`.
3. Use its `slug` as the `category` of products. The homepage, footer, filters and `/categories/[slug]` pages pick it up automatically.

## Known limitations

- **No automated tests** (the `tests/` folder is empty).
- **Cart and profile** are placeholders: they open an explanatory popover only.
- Social platforms do not render SVG for link previews, so replace the Open Graph/hero image with a JPG or PNG before launch.
- Search runs on form submit (press Enter or click Search), not as-you-type.
- The mobile menu has Escape-to-close and focus management but not a full focus trap.
