# Mahira & Muse

A complete Next.js 15 storefront and administration app for a fashion and lifestyle store.

## Run locally on macOS

See [MAC_SETUP.md](./MAC_SETUP.md) for the complete Mac setup, demo-mode instructions, optional Supabase configuration, and validation commands.

## Run locally on Windows

```powershell
cd C:\Users\sohailam\Desktop\dev-test\maison-muse
npm install
npm run dev
```

Open `http://127.0.0.1:3000`. With no Supabase environment variables, the app runs in demo mode using local catalog data.

## Connect Supabase

1. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL`.
2. Run `supabase.sql` in the Supabase SQL editor.
3. Create an account, then set `role = 'admin'` for that user in the `profiles` table.
4. Allow `http://localhost:3000/auth/callback` in Supabase Auth redirect URLs.
5. Sign in as the admin and add categories and products, configure payment options, and delivery fees in `/admin`.

## Features

- Customer storefront, category/product browsing, search, price sorting, and persistent shopping bag
- Supabase authentication, password recovery, checkout, UPI payment proof, WhatsApp contact, and cash-on-delivery options
- Customer order history, order details, and cancellation of eligible pending orders
- Admin product/category management, inventory and featured/visibility controls, delivery/payment settings, order status workflow, and private payment-proof viewing
- Demo storefront when Supabase environment variables are unset; demo mode does not place real orders or enable admin management

Run `npm run typecheck`, `npm test`, `npm run build`, and `npm audit` to check the project.
