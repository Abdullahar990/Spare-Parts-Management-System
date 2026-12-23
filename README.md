# Spare Parts Management System (SPMS)

This is a port of the original PHP + MySQL project, kept unchanged in [`legacy-php/`](legacy-php/), to Next.js and Supabase.

Live demo: https://abdullah-spare-parts.vercel.app

![Dashboard with product count, stock value and a stock chart](public/og.png)

"Start demo" creates an anonymous account with a private copy of made-up sample data. An hourly cron job, set up in `supabase/migrations/`, deletes anonymous accounts older than 24 hours, with their data.

## Run it

Needs Node 26 and a Supabase project.

1. Apply `supabase/migrations/`, add `spareparts` to the exposed API schemas and turn on anonymous sign-ins.
2. Put `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. The build needs both.
3. `npm install`, then `npm run dev`.

Checks: `npm run lint`, `npm test`, `npm run build`. `npm run test:rls` runs the security tests against the real database and creates two anonymous accounts each time.

## Schema (`spareparts`)

- `suppliers`: name, location, email.
- `products`: name, description, price, stock.
- `product_supplier`: which suppliers provide which product.

Every table has an `owner_id` and Row Level Security, so a visitor can only read and change their own rows. `save_product` saves a product and its suppliers together. `start_demo` gives a new account the sample data once. `reset_demo` restores the sample data.

## What changed from the PHP version

- The login checked only the password, against every user. It is gone; accounts are handled by Supabase.
- `delete.php` put the table name straight into SQL. It is gone.
- The dashboard now shows counts, low stock, total stock value and a stock chart.
- Products have a price and a stock level.

## Not ported

The Users page and image upload.

## Limits

- Demo data only, deleted after 24 hours.
- Up to 200 products and 200 suppliers per visitor.
- Anonymous sign-ins are limited to 30 per hour per IP address.
- If the database does not answer within 8 seconds, the app shows bundled sample data, read-only, with a "Try again" button.
