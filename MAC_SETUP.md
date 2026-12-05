# Mahira & Muse: local setup and launch guide

This guide covers running the website on macOS, configuring its Supabase-backed customer and admin features, deploying the website, and preparing a separate Android app for Google Play.

## What this repository can launch today

The project is a **Next.js website**, not an Android application. It contains the customer storefront, bag, checkout, customer account/order pages, and `/admin` website. It includes a PWA manifest, app icons, and a service worker that provides an offline fallback page; it does not include Android app source or a Play Store-ready app bundle. Product browsing, account, and checkout still require an internet connection.

The current checkout supports manually verified UPI payments, WhatsApp confirmation, and cash on delivery. It does not integrate a card/online payment gateway.

| Target | Current state |
|---|---|
| Local demo website | Ready; works without Supabase |
| Production customer website | Requires a deployed Next.js host, Supabase project/data, domain, and production configuration |
| Website admin | Included at `/admin`; requires a Supabase user granted the `admin` role |
| Google Play app | Not included; build a native Android app or first make the website a PWA and package it as a Trusted Web Activity |
| Play account deletion | Not implemented; add in-app deletion and a public deletion-request page before publishing an app that allows account creation |

These are launch instructions, not a deployment or Play Console submission. You must own/configure the hosting, domain, Supabase, business, and developer accounts and submit the release yourself.

## 1. Install prerequisites on macOS

1. Install **Node.js 20 LTS or later** from [nodejs.org](https://nodejs.org/) or with Homebrew:

   ```bash
   brew install node
   ```

2. Confirm Node.js and npm are available:

   ```bash
   node --version
   npm --version
   ```

3. If you plan to deploy from Git, install Git and ensure the project is in a GitHub repository accessible to your deployment account.

## 2. Open the project and run locally

Change to the project folder (replace the example path with where you put it):

```bash
cd ~/Projects/maison-muse
npm install
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). With no Supabase environment variables, the store runs in demo mode with local sample catalog data. Demo mode is for browsing; it does not place real orders or enable store administration.

Stop the development server with **Control-C** in Terminal.

## 3. Configure Supabase for real customers and admin

1. Create a Supabase project and keep its Project URL and **public anon/publishable key** available.
2. In the Supabase Dashboard, open **SQL Editor** and run [`supabase.sql`](./supabase.sql) against the new project.
   For an existing project, run the updated script as a migration too; it adds the delivery-location setting and replaces the order RPC. Existing PIN-code-only settings do not identify deliverable villages/localities, so checkout remains unavailable until an admin configures full locations.
3. Run [`supabase-discounts-migration.sql`](./supabase-discounts-migration.sql) after `supabase.sql`. This creates coupons, adds discount fields to orders, seeds WELCOME10 and FLAT100, and installs the transactional discount/reward validation functions.
4. Run [`supabase/migrations/add_user_addresses.sql`](./supabase/migrations/add_user_addresses.sql) in the same project. It creates the RLS-protected saved address book and default-address trigger, and stores an optional email on each address. Re-run this idempotent migration to add the email field to an address table created by an earlier version.
   If `/admin` reports that `public.coupons` is missing from the schema cache, the discounts migration has not been applied to the Supabase project configured in `.env.local`. Verify the project URL, run it there, then refresh `/admin`. If it already succeeded, refresh PostgREST's schema cache from the SQL Editor with `notify pgrst, 'reload schema';`.
   If checkout or the account page reports that `public.user_addresses` is missing, verify the project URL and run the address-book migration there.
5. Create a local environment file:

   ```bash
   cp .env.example .env.local
   ```

6. Set the local values in `.env.local`:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

   Never put a Supabase service-role key in a `NEXT_PUBLIC_*` variable or in this app's browser-accessible environment.

7. In Supabase **Authentication → URL Configuration**, set the local Site URL to `http://localhost:3000` and allow `http://localhost:3000/auth/callback` for local confirmation and password-reset links.
8. Restart the dev server after changing `.env.local`:

   ```bash
   npm run dev
   ```

9. Register a customer account in the website. In **Table Editor → profiles**, find the row with that user's ID and set `role` to `admin`. Do not make every customer an admin.
10. Sign in as that user and open [http://127.0.0.1:3000/admin](http://127.0.0.1:3000/admin).
11. In the admin page, add categories, products, delivery locations, and coupons. Delivery locations use `Locality or village | City | State | PIN code`. Coupons support percentage or fixed INR discounts, expiry, usage limits, and optional order minimums.
12. Create a separate non-admin account and test the complete customer flow. Confirm a configured delivery location can place an order, an unlisted location is rejected, WELCOME10 and FLAT100 apply their configured restrictions, coupons cannot stack with the fifth-item reward, and saved addresses are private and use only an exact configured locality/city/state/PIN combination (customers enter only their street details). Legacy addresses without a matching configured location must be edited before checkout. Also verify orders, stock changes, cancellation, and payment-proof access.

The SQL creates tables and secure database policies, but does **not** seed product/category data. Catalog entries are added through the admin interface. Configure Supabase Auth email delivery (prefer a verified custom SMTP provider for a real launch) and test confirmation and reset emails.

## 4. Run checks before launch

Run these commands from the project root:

```bash
npm run typecheck
npm test
npm run build
npm audit
```

For a local production-mode smoke test:

```bash
npm run build
npm run start
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000), then stop the server with Control-C.

## 5. Prepare production settings

Before deploying:

1. Choose and register your production domain. Deploy the site over HTTPS.
2. Ensure the production Supabase project has the latest [`supabase.sql`](./supabase.sql) schema, correct RLS policies, a private `payment-proofs` bucket, and a row in `store_settings`.
3. Load real categories/products from `/admin`; replace any demo or placeholder imagery and content.
4. Decide which payment methods you really support. UPI proof is manually reviewed; WhatsApp is a contact/confirmation flow; COD availability is controlled in admin. **Do not advertise card payments or automatic UPI verification:** those require a payment provider integration that is not part of this app.
5. Prepare and publish your privacy policy, terms, delivery/return/refund rules, customer-support contact, and any business/tax details required in your jurisdiction. Ensure the text matches your actual data and payment practices.
6. Configure a verified email sender/SMTP provider in Supabase; test sign-up confirmation, password reset, and expired-link handling.
7. Create a non-admin test customer and an admin account. Keep the admin credentials private. Confirm an ordinary customer cannot access `/admin`.
8. Never commit `.env.local`, private signing keys, or credentials to Git. Use the hosting provider's environment-variable dashboard.

## 6. Deploy the website

Use a **Node/serverless Next.js deployment**, not a static export. This app depends on Server Components, Server Actions, middleware, authentication cookies, and database access; a static HTML export cannot run those features.

### Option A — Vercel (recommended for this Next.js app)

1. Push the project to a Git provider such as GitHub. Include `package.json` and `package-lock.json`; exclude `.env.local` and `node_modules`.
2. In [Vercel](https://vercel.com/), choose **Add New → Project**, import the repository, and select the `maison-muse` repository root as the project root.
3. Keep the detected **Next.js** framework and default build/output settings. The project already has `npm run build`.
4. In **Project → Settings → Environment Variables**, add the following for **Production**:

   ```text
   NEXT_PUBLIC_SUPABASE_URL       https://YOUR_PROJECT_ID.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY  YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
   NEXT_PUBLIC_SITE_URL           https://YOUR_DOMAIN
   ```

   Use your chosen canonical URL, such as `https://maisonmuse.example`. Add the Supabase URL/key to Preview only if you intend to use a separate test environment. Set `NEXT_PUBLIC_SITE_URL` to the correct URL for each environment. These `NEXT_PUBLIC_*` values are included at build time; redeploy after changing them.

5. Deploy. Wait for the build to succeed, open the Vercel-provided HTTPS URL, and test the storefront, sign-in, admin, and order flows against your production Supabase project.
6. In **Project → Settings → Domains**, add your domain and follow the exact DNS instructions Vercel displays. Wait for domain verification and its TLS certificate.
7. After your final domain is known, set `NEXT_PUBLIC_SITE_URL=https://YOUR_DOMAIN` in Vercel and redeploy.
8. In Supabase **Authentication → URL Configuration**, set the production Site URL to `https://YOUR_DOMAIN` and add the exact production callback:

   ```text
   https://YOUR_DOMAIN/auth/callback
   ```

   Add local and staging callback URLs only as needed. Avoid broad production wildcards. Test email confirmation and password reset from the deployed site.

### Option B — Netlify

1. Import the Git repository in [Netlify](https://www.netlify.com/).
2. Set the base directory to the project root (`maison-muse` if the repository contains multiple projects).
3. Use `npm run build` as the build command. Let Netlify's Next.js adapter detect the Next.js output; **do not** set `out` as a static publish directory and do not add a single-page-app catch-all redirect.
4. In **Site configuration → Environment variables**, add the three production variables shown in Option A. Use the production domain for `NEXT_PUBLIC_SITE_URL`.
5. Deploy and wait for Netlify's Next.js adapter build to finish.
6. Add the custom domain in Netlify's domain settings, apply the DNS records Netlify provides, wait for HTTPS, and then confirm the canonical URL and Supabase redirect URLs match.
7. Smoke-test authentication, server actions, checkout, admin updates, images, and order status changes on the deployed site.

### Option C — Render

1. Create a **Web Service** in [Render](https://render.com/) from the Git repository, using the `maison-muse` project root.
2. Select Node as the runtime and configure:

   ```text
   Build command: npm ci && npm run build
   Start command: npm run start
   ```

   The production start script binds to `0.0.0.0` and Next.js uses the `PORT` provided by Render.

3. Set Node.js to a supported LTS release (20 or later).
4. Add the same three production environment variables from Option A in the service's **Environment** settings.
5. Deploy the service and wait until it reports healthy. Open the Render URL and smoke-test all routes and server-backed actions.
6. Add your custom domain in Render, configure the shown DNS records, wait for HTTPS, set `NEXT_PUBLIC_SITE_URL` to the canonical domain, and redeploy.
7. Update the Supabase production Site URL and exact `/auth/callback` redirect to that domain.

### Option D — Railway

1. Create a project in [Railway](https://railway.com/) and deploy the GitHub repository as a service. Set the service root directory to the `maison-muse` app root if needed.
2. Configure the service to use Node.js and these commands:

   ```text
   Build command: npm ci && npm run build
   Start command: npm run start
   ```

3. Add the three production environment variables from Option A in the service's Variables settings.
4. Deploy and generate a Railway domain under the service's networking/domain settings.
5. Smoke-test the generated HTTPS domain, then add a custom domain and configure its displayed DNS records.
6. Update `NEXT_PUBLIC_SITE_URL`, redeploy, and configure the production Supabase Site URL and callback redirect for the final domain.

### Option E — another Node.js host or VPS

Choose a host that supports a persistent Node.js process and the Next.js App Router features used by this project. Configure:

```text
Node.js: 20 LTS or later
Install: npm ci
Build:   npm run build
Start:   npm run start
```

Set the three production environment variables from Option A in the host's secret/environment settings. Keep the process listening on the host-provided `PORT` and publicly reachable interface. If self-hosting on a VPS, put a maintained reverse proxy such as Caddy or Nginx in front of Next.js, configure HTTPS, restart the service on failure, and keep OS/runtime updates and backups current. Do not deploy this app as static files only.

## 7. Finish website and admin launch

After deployment and DNS/HTTPS are working:

1. Confirm production Supabase URL/key and `NEXT_PUBLIC_SITE_URL` are set for the production deployment.
2. Configure Supabase **Site URL** as the final canonical HTTPS domain and allow the exact `/auth/callback` URL. Ensure password-reset redirect links land on `/account/password`.
3. Register through the production website; promote only the intended owner/admin user in Supabase `profiles`.
4. Sign in at `https://YOUR_DOMAIN/login`, then open `https://YOUR_DOMAIN/admin`.
5. In admin, create categories and products, add working HTTPS image URLs, validate sale pricing and stock, and configure payment/delivery settings. Confirm a hidden product is not visible to customers.
6. Place a small test order using each enabled payment option. For UPI, verify private proof upload and admin-only view. Test a valid status transition and customer cancellation while pending. Ensure stock is restored on cancellation.
7. Check the deployed site from a phone and desktop; review product images, checkout validation, confirmation/reset mail, error pages, and customer/admin access.
8. Monitor hosting logs and Supabase logs. Arrange regular database backups and have a process to handle customer orders, returns, refunds, and support.

## 8. Google Play Store: prerequisites and release path

### Important: this project is not currently a Play Store app

The website can be deployed from this repository and meets the initial PWA setup for testing, but it does not produce an Android APK/AAB. It has no Android project or account-deletion flow. **Do not upload this website's build output to Play Console**; Next.js `.next` output is not an Android app.

Choose one Android approach:

#### Approach 1 — Build a native Android client (recommended for a full shopping app)

1. Create a separate Android client project (for example, React Native/Expo) with a unique reverse-domain package ID. This client is not included in this repository.
2. Implement and test the actual customer flows in the Android app: product browsing, bag, authentication, checkout/payment methods, order history, order cancellation, support, and account deletion. Reuse the production Supabase backend only through its public client key and RLS-protected APIs.
3. Keep the website admin as the web admin at `https://YOUR_DOMAIN/admin`; do not put admin/service-role credentials in the Android application.
4. Build a signed Android App Bundle (`.aab`) using the chosen Android build tool. Increment the version code for each release and retain signing credentials securely.
5. Continue at **Play Console release steps** below.

#### Approach 2 — Wrap the website as a Trusted Web Activity (TWA)

This is a distinct Android packaging project and is only suitable after the deployed website is a real PWA. A thin website wrapper may not provide sufficient app functionality or meet Play review; comply with Play's functionality and quality rules.

1. Deploy the production website on a domain you own with valid HTTPS and make it mobile-ready.
2. The repository includes a manifest, app icons, and a service worker with an offline fallback page. Confirm the final branding and icon artwork, and remember that catalog, account, and checkout features require internet access.
3. Test that the manifest, icons, offline page, and service worker are publicly reachable from the production domain and that the PWA is installable before packaging.
4. On a Mac, install the Android toolchain required by Bubblewrap (Node.js, Java/JDK, and Android SDK) following the current [Bubblewrap instructions](https://github.com/GoogleChromeLabs/bubblewrap/blob/main/packages/cli/README.md).
5. Initialize a separate TWA Android project from the deployed manifest URL:

   ```bash
   npm install --global @bubblewrap/cli
   bubblewrap init --manifest https://YOUR_DOMAIN/manifest.webmanifest
   ```

   Choose a unique reverse-domain Android package ID (for example, `com.yourcompany.maisonmuse`) and review every generated app setting. Do not use the example ID literally.

6. Generate and securely back up the signing key using the current Bubblewrap/Android instructions. Never commit the keystore or passwords to Git.
7. Build the Android project with Bubblewrap and retain the generated `.aab` for Play Console. Test the app on real Android devices.
8. Set up Android Digital Asset Links: publish the correct `assetlinks.json` at `https://YOUR_DOMAIN/.well-known/assetlinks.json`, with the exact package ID and SHA-256 signing-certificate fingerprint used by the Play-distributed app. The file must be served over HTTPS without redirects. Verify the association after upload; Google Play App Signing can use a different app-signing certificate than your local upload key, so use the certificate fingerprints from Play Console for the production association.
9. Continue at **Play Console release steps** below.

### Play Console release steps (native app or TWA)

1. Create a verified [Google Play developer account](https://play.google.com/console/). Complete the account identity and organization details required for your account type. Account verification and any current fees are handled by Google.
2. In Play Console, choose **Create app**, enter the final app name/default language/app type, and register the unique package ID. Accept the applicable declarations and Play App Signing terms.
3. In the store listing, provide the real app description, icon, screenshots from the actual Android app, contact email, support website, and privacy-policy URL. Do not describe features the released app does not contain.
4. Complete **App content** and policy declarations, target audience/content rating, ads declaration where relevant, and the **Data safety** form using the app, backend, and every included SDK's real data practices. This store uses account/contact/address/order data and may process payment-proof images through Supabase; declare accurately and explain it in the privacy policy.
5. **Account deletion is a release blocker for this app:** because users can create accounts, Google Play requires an in-app way to request account and associated-data deletion plus a working public web page where deletion can be requested. Neither deletion flow currently exists in this project. Implement and verify both before submitting a Play release, then enter the deletion URL in Play Console.
6. If Play Console requires reviewer access to signed-in features, provide working reviewer instructions/test credentials and any required resources using Play Console's designated fields. Do not put credentials in the public listing or source repository.
7. Upload the signed `.aab` to an internal testing track first. Install and test the Play-delivered build, including auth callbacks, deep links, checkout, screen sizes, and account deletion.
8. Complete the testing track required for your developer account. **For personal developer accounts created after 13 November 2023, Google's current requirement is a closed test with at least 12 opted-in testers continuously for 14 days before applying for production access.** Check the current Play Console dashboard because requirements may differ by account and can change.
9. Complete the current Android target API, app signing, policy and release checks shown in Play Console. Submit for review and wait for approval before announcing availability.
10. For each later release, increase the Android version code, rebuild/sign the app bundle, test it, and create a staged rollout before going to 100%.

## Official platform and policy references

- [Next.js deployment guide](https://nextjs.org/docs/app/getting-started/deploying)
- [Vercel: Next.js](https://vercel.com/docs/frameworks/full-stack/nextjs)
- [Netlify: Next.js](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)
- [Render: deploy a Next.js app](https://render.com/docs/deploy-nextjs-app)
- [Railway: Next.js guide](https://docs.railway.com/guides/nextjs)
- [Supabase: auth redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
- [Android: Digital Asset Links](https://developer.android.com/training/app-links/configure-assetlinks)
- [Bubblewrap CLI](https://github.com/GoogleChromeLabs/bubblewrap/blob/main/packages/cli/README.md)
- [Google Play: create and set up an app](https://support.google.com/googleplay/android-developer/answer/9859152)
- [Google Play: testing requirements for new personal accounts](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Google Play: Data safety](https://support.google.com/googleplay/android-developer/answer/10787469)
- [Google Play: account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111)

## Troubleshooting

- **`node` or `npm` not found:** install Node.js 20 LTS or later, then close and reopen Terminal.
- **Port 3000 is already in use:** stop the other server with Control-C or run the development server on another port.
- **Supabase configuration error:** check both Supabase values in `.env.local` (or your hosting provider's environment settings), then restart/redeploy.
- **Sign-up/reset links point to localhost or fail:** set `NEXT_PUBLIC_SITE_URL` to the exact environment's URL, update Supabase Site URL and redirect allow list, and redeploy.
- **Production catalog is empty:** use `/admin` to add categories and products and make sure products are active.
- **Admin page redirects or denies access:** verify the signed-in user's `profiles.role` is exactly `admin`.
- **Render/Railway deployment is not reachable:** confirm the build succeeded, the start command is `npm run start`, and the service is listening on its provided port.
- **AAB upload fails:** check the package ID, version code, signing/upload key, and target API requirements in Play Console. The current policy may change; follow the errors and requirements shown for your release.
