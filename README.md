# Spare Parts Management System (SPMS)

This is a port of the original PHP + MySQL project, kept unchanged in [`legacy-php/`](legacy-php/), to Next.js and Supabase.

Live demo: https://abdullah-spare-parts.vercel.app

![The product list: a searchable, sortable table with stock levels](public/og.png)

- **Products**: a sortable table with a stock filter (all, low, out of stock). Search, filter and sort are in the URL. A row opens the product to view, edit or delete it.
- **Suppliers**: the same table, with email links and each supplier's product count.
- **Overview**: what is out or low, total stock value, products per supplier and a stock chart.
- Light and dark, following the system, with a switch.

"Start demo" creates an anonymous account with a private copy of made-up sample data. An hourly cron job, set up in `supabase/migrations/`, deletes anonymous accounts older than 24 hours, with their data.

## Run it

Needs Node 26 and a Supabase project.

1. Apply `supabase/migrations/`, add `spareparts` to the exposed API schemas and turn on anonymous sign-ins.
2. Put `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. The build needs both.
3. `npm install`, then `npm run dev`.

## Tests

- `npm run lint`, `npm test` (calculations, validation, the sorting and filtering in the URL), `npm run build`.
- `npm run test:e2e` (after a build): browser tests in the installed Chrome, on ports 3430 and up. They use a fake database in memory. The `@db` test runs only against a local Supabase.
- `npm run test:rls`: security tests against the database in `.env.local`. It creates two anonymous accounts each time.
- GitHub Actions runs all of this against a throwaway Supabase, in Chromium, Firefox and WebKit, plus Lighthouse.

## Schema (`spareparts`)

- `suppliers`: name, location, email.
- `products`: name, description, price, stock.
- `product_supplier`: which suppliers provide which product.

Every table has an `owner_id` and Row Level Security, so a visitor can only read and change their own rows. `save_product` saves a product and its suppliers together. `start_demo` gives a new account the sample data once. `reset_demo` restores the sample data.

## What changed from the PHP version

- The login checked only the password, against every user. It is gone; accounts are handled by Supabase.
- `delete.php` put the table name straight into SQL. It is gone.
- The overview (`/dashboard`) now shows low stock, total stock value and a stock chart.
- Products have a price and a stock level.

## Not ported

The Users page and image upload.

## Limits

- Demo data only, deleted after 24 hours.
- Up to 200 products and 200 suppliers per visitor.
- Anonymous sign-ins are limited to 30 per hour per IP address.
- If the database does not answer within 8 seconds, the app shows bundled sample data, read-only, with a "Try again" button.
