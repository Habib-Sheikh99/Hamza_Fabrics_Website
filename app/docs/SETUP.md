# Hamza Fabrics – Setup, Security and Testing Guide

Everything the business owner has to do by hand is listed here. Nothing here requires the Supabase
**secret / service-role key** or the database password – the app never uses them.

> All sales, prices and stock are **per suit** (PKR). Metres are not used anywhere.

---

## 1. Run the database migrations (Supabase Dashboard)

1. Open <https://supabase.com/dashboard> → your project → **SQL Editor** → **New query**.
2. Open each file from `supabase/migrations/` **in this order**, paste the whole file, press **Run**:

| Order | File | What it does |
|------|------|--------------|
| 1 | `0001_schema.sql` | Tables, enums, constraints, indexes |
| 2 | `0002_rls_and_security.sql` | Row Level Security on every table, least-privilege grants |
| 3 | `0003_business_functions.sql` | Order creation, stock handling, payments, admin functions |
| 4 | `0004_storage.sql` | Storage buckets + storage policies |
| 5 | `0005_optional_sample_catalog.sql` | **Optional.** The 8 sample products as *drafts* with no price/stock |

Each file must finish with “Success”. If one fails, stop and send me the error – do not skip it.
Run each file **once** (they are not written to be re-run, except 0005).

### Verify security (strongly recommended)

Paste `supabase/tests/rls_tests.sql` into a new SQL query and run it. It simulates an anonymous
visitor, two customers, a wholesale customer and an admin, checks that forbidden actions are
refused, and **rolls everything back**. Read the “Messages / Notices” output: every line should
start with `PASS`, ending with `=== ALL RLS / BUSINESS-RULE CHECKS PASSED ===`.
(If your project refuses the test's direct insert into `auth.users`, tell me and I will adapt it.)

## 2. Storage buckets

Migration `0004` creates both buckets and their policies. Check **Storage** in the dashboard:

| Bucket | Public? | Limits | Who can do what |
|--------|---------|--------|-----------------|
| `product-images` | **Public** (read) | 5 MB, JPG/PNG/WebP/AVIF | Only admins can upload/replace/delete |
| `payment-receipts` | **Private** | 5 MB, JPG/PNG/WebP/PDF | A customer can upload/read only inside their own folder `<user-id>/…`; admins can read all (via 5-minute signed links) |

If you prefer to create them by hand (Storage → New bucket) use exactly these names and settings,
but the **policies in `0004_storage.sql` are still required**.

## 3. Authentication settings (Supabase Dashboard → Authentication)

1. **URL Configuration**
   - *Site URL*: your production address, e.g. `https://hamzafabrics.com` (or the `*.vercel.app` URL for now).
   - *Redirect URLs* – add: `https://YOUR-DOMAIN/auth/callback`, `http://localhost:3000/auth/callback`
     and, for Vercel previews, `https://*-YOUR-TEAM.vercel.app/auth/callback`.
2. **Sign In / Providers → Email**: keep *Confirm email* **on** (recommended). Customers must click the
   confirmation link before their first login. Password minimum length: 8 or more.
3. Supabase's built-in e-mail sender is heavily rate-limited. For a real shop configure your own
   **SMTP provider** (Authentication → SMTP Settings) before launch.

## 4. Create the first administrator

Administrators cannot be created from the website (that would be a privilege-escalation risk).

1. Register normally at `/register` with the e-mail you want to use as admin and confirm the e-mail.
2. In the **SQL Editor** run (replace the address):

```sql
update public.profiles
   set role = 'admin'
 where id = (select id from auth.users where email = 'owner@example.com');
```

3. Sign in again. The account menu now shows **Admin dashboard** (`/admin`).

Only run that statement for people you trust completely. To remove admin rights set `role = 'customer'`.

## 5. Environment variables

| Variable | Value | Secret? |
|----------|-------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL, e.g. `https://xxxx.supabase.co` | No |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_…`) | No – safe in the browser because RLS protects the data |
| `NEXT_PUBLIC_SITE_URL` | Your public site address | No |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Digits only with country code (existing setting) | No |

* Local development: put them in `.env.local` (already git-ignored). `.env.example` shows the names.
* **Never** add the Supabase secret key, service-role key or database password anywhere.

### Vercel

1. Vercel → your project → **Settings → Environment Variables**.
2. Add the four variables above. Tick **Production**, **Preview** *and* **Development** for each.
   (Use your real domain for `NEXT_PUBLIC_SITE_URL` in Production; the preview URL can be left as the production
   one or set per-environment.)
3. **Redeploy** (Deployments → ⋯ → Redeploy) – `NEXT_PUBLIC_*` values are baked in at build time.
4. Add the Vercel domain(s) to Supabase *Redirect URLs* (step 3).

## 6. First run

```bash
cd app
npm install        # installs the new dependencies (@supabase/ssr, @supabase/supabase-js, zod)
npm run typecheck
npm run lint
npm run build
npm run dev
```

## 7. Setting up the shop (as admin)

1. **Store settings**: contact details, bank-transfer details, **shipping charge** and optional free-shipping threshold.
2. **Categories & collections**: check/adjust them.
3. **Products**: for each product set the real **retail price per suit**, optional **wholesale price per suit +
   minimum wholesale suits**, add **colours with stock in suits**, upload images, then set the status to **Published**.
   (A product cannot be published without a retail price.)

## 8. Business rules (enforced in the database, not the browser)

* Prices come from the database. The browser only sends variant ids and quantities.
* Retail customers pay the retail price per suit.
* **Approved** wholesale customers pay the wholesale price per suit for products that have wholesale terms.
  The minimum is per **product** (all colours of that product added together). Below the minimum the order is
  **refused** with a clear message (it is not silently charged retail).
  Products without wholesale terms are charged retail.
* Stock is checked and reduced inside one locked transaction when the order is placed – it cannot oversell.
  Cancelling an order returns the suits to stock exactly once. (Marking a payment “Refunded” alone does not
  restock; cancel the order if the goods are not shipped, or adjust stock manually after a return.)
* A double-click/refresh re-submits with the same idempotency key and returns the original order.
* Customers cannot change payment status, role, wholesale status, prices or stock (no table grants / RLS).
* Wholesale prices are invisible to the public and retail customers (RLS on `product_wholesale_terms`).
* Bank details are not readable from the table by customers; they get them only through `get_bank_details()`.

## 9. Manual test checklist

**Visitor**: browse `/products`, open a product, add to cart (guest), open `/cart` – no wholesale price visible.
**Customer**: register → confirm e-mail → login → logout → “Forgot password” flow → account page edits.
Guest cart items appear in the account cart after login. Place a **COD** order and a **bank-transfer** order
(upload a receipt from the order page). Try quantities above stock – must be refused.
**Wholesale**: apply from `/account`; as admin approve at `/admin/customers`; the customer now sees wholesale price
on products and gets an error under the minimum quantity.
**Admin**: create/edit/archive a product, colours and stock, upload an image, change order status, mark a bank
transfer as paid, cancel an order (stock returns), edit shipping charge and see checkout update.
**Security**: while signed in as a normal customer open `/admin` (redirected) and another customer's order URL (404).
Run `supabase/tests/rls_tests.sql`.
**Mobile**: check header, product page, cart, checkout and admin tables at phone width.

## 10. Not included yet / needs you

* **Online payments** (Safepay, PayFast, JazzCash, Easypaisa): not implemented. The `payments` table
  (`provider`, `provider_reference`) and the `online` payment method are ready for it; a gateway needs a merchant
  account, its secret keys (server-side only) and a webhook route that marks payments paid **only** after the
  gateway confirms. Nothing marks an online payment as paid today.
* Guests cannot place orders – a customer account is required at checkout (guest *carts* work).
* No e-mail notifications for orders yet (needs an e-mail provider).
* Collections can be managed and attached to products, but there is no public collection page yet.
* Product search/filter runs in memory over published products (fine for hundreds of products).
* The old static sample data was moved to `../legacy-static-data/` (not used).
