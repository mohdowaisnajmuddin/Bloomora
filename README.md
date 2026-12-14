# Bloomora — Cosmic Luxury Single-Product E-Commerce Storefront

Bloomora is a pre-launch single-product e-commerce application for **Bloomora GalaxyGlow** (Galaxy Starry Sky LED Projector USB Nightlight), built with React, TypeScript, Vite, Tailwind CSS, React Router, Firebase Authentication, Cloud Firestore, Express (local/Node server), and Cloudflare Pages Functions.

Planned launch bundle pricing (stored in exact integer cents):
- **Solo Glow** (1 projector): `$21.50 USD`
- **Duo Glow** (2 projectors, recommended default): `$39.99 USD` (saves `$3.01` vs. `$43.00`)
- **Galaxy Trio** (3 projectors, best value): `$54.99 USD` (saves `$9.51` vs. `$64.50`)
- Quantities above 3 automatically compute the lowest total using available bundle combinations.

Live checkout and payment collection remain **disabled** during pre-launch (`checkoutEnabled` does not bypass `getPaymentCapability()`).

---

## Key Features

- **Cosmic Luxury Storefront (`/`)**: Announcement bar, sticky 3-zone header, cinematic hero (`"Your Room. Your Universe."`), 4 benefit cards, interactive Before & After room transformation slider, 6 lifestyle cards, GalaxyGlow showcase + interactive Bundle Selector, editable seasonal campaigns (Christmas, New Year 2027, Valentine's Day), FAQ accordion, and Turnstile-gated `"Be Part of Our Universe."` waitlist form.
- **Dedicated Product Page (`/product/galaxyglow`)**: Multi-image gallery with lightbox zoom, product demonstration video/ambient preview, supplier-listed specifications (customer-facing supplier SKU omitted), bundle pricing selector, Add to Cart, Join Waitlist, and sticky mobile shopping bar.
- **Shopping Cart (`/cart` & Slide-Over Drawer)**: `localStorage`-persisted cart (`bloomora_cart_v1`), quantity controls (1–20), automatic regular total, bundle discount savings, subtotal calculations, and pre-launch waitlist prompt.
- **Customer Account System (`/login`, `/register`, `/account`, `/track-order`)**: Firebase Authentication with Email/Password registration, email verification links, password reset, Google Sign-In, isolated customer profiles (`/users/{uid}`), and customer-scoped order tracking.
- **Protected Admin Dashboard (`/admin`)**:
  - **Overview**: Real-time KPIs computed from Firestore `waitlist`, `orders`, and `users`, including Gross Contribution and Estimated Net After Fees (2.9% + $0.30) & 3% Refund Reserve.
  - **Customers**: Search registered customer accounts, view order counts per customer, update customer shipping details, export customer records to CSV, and create a linked manual CJdropshipping order directly from a customer profile.
  - **Product & Campaigns**: Edit bundle launch pricing (integer cents), internal SKU, descriptions, images, video URL, specs, and seasonal campaign copy.
  - **Waitlist Management**: Search, filter, update notification status, delete entries, and export CSV.
  - **Manual CJdropshipping Order Management**: Record and track manual CJ orders (`Pending` through `Delivered`/`Refunded`), supplier costs, shipping charges, CJ Order IDs, carrier tracking numbers, and export CSV for manual entry inside CJdropshipping.
  - **Profit Calculator**: Integer-cent contribution simulator modeling product cost, shipping, payment processing percentage + fixed fee, refund reserve %, and packaging across Solo Glow, Duo Glow, Galaxy Trio, and custom quantities.
  - **Store Settings**: Manage pre-launch mode, availability flags, synced bundle pricing, announcement bar, seasonal headline, contact email, shipping notice, and social links.
- **Information & Pre-Launch Draft Policy Pages**: About Us, Contact Us (pre-launch email composer with `mailto:` + copy-to-clipboard), FAQs, Track Order, Shipping Policy (Draft), Refund Policy (Draft), Privacy Policy (Draft), Terms & Conditions (Draft), and custom 404.

---

## Firebase Setup Instructions (Free Spark Tier Compatible)

1. **Firebase Project & Config**:
   - Ensure `firebase-applet-config.json` is present in the project root.
   - Never place Firebase Admin service account keys or payment secrets in frontend code.
2. **Enable Authentication Providers** in the Firebase Console (`Authentication -> Sign-in method`):
   - Enable **Email/Password** (required for customer registration, email verification, and password reset).
   - Enable **Google** (required for Google Sign-In).
   - Under `Authentication -> Settings -> Authorized domains`, add your production Cloudflare Pages domain (e.g., `bloomora.pages.dev`) and any custom domain.
3. **Security Rules (`firestore.rules`)**:
   - Enforces strict PII isolation (`/users/{uid}`, `/waitlist/{emailHash}`, `/orders/{id}`), verified email checks (`email_verified == true`), SHA-256 waitlist deduplication, positive integer-cent bundle pricing validation, and admin verification via `/admins/{uid}` or the bootstrapped admin email.
   - Lint rules locally anytime with:
     ```bash
     npx eslint firestore.rules
     ```
4. **Initialize Catalog in Firestore**:
   - Sign in with a verified administrator account, open `/admin`, and click **Initialize Catalog in Firestore** to seed `products/galaxyglow` and `storeSettings/global`.

---

## Cloudflare Turnstile Setup (Required to Enable Public Waitlist)

Public waitlist submissions remain **paused and disabled by default** until genuine Cloudflare Turnstile verification is configured on both the client and server:

1. In the Cloudflare Dashboard (free plan), go to **Turnstile -> Add Widget**:
   - Add your Cloudflare Pages hostnames (e.g., `bloomora.pages.dev`) and `localhost` for local testing.
   - Choose **Managed** or **Non-Interactive** widget mode.
2. Copy the **Site Key** and **Secret Key**.
3. Configure environment variables:
   - **Local Dev (`.env` / `.env.local` — never commit secrets)**:
     ```env
     VITE_TURNSTILE_SITE_KEY="your-turnstile-site-key"
     TURNSTILE_SECRET_KEY="your-turnstile-secret-key"
     ```
   - **Cloudflare Pages Dashboard (`Settings -> Environment variables`)**:
     - Add `VITE_TURNSTILE_SITE_KEY` (Plaintext — embedded into the frontend Vite bundle at build time).
     - Add `TURNSTILE_SECRET_KEY` as an **Encrypted** runtime variable (read server-side by `/functions/api/waitlist/verify-turnstile.ts`).

---

## GitHub & Cloudflare Pages Deployment Instructions (Free Tier)

1. **Push repository to GitHub**:
   - Confirm `.env` and any local secrets are excluded by `.gitignore` (`git status` should not stage secret files).
   - Commit and push your repository to GitHub (`main` branch).
2. **Connect GitHub Repository to Cloudflare Pages**:
   - In the Cloudflare Dashboard, open **Workers & Pages -> Create -> Pages -> Connect to Git** and select your GitHub repository.
   - **Production branch**: `main`
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. **Set Cloudflare Pages Environment Variables**:
   - Under **Settings -> Variables and Secrets** (for both Production and Preview if desired):
     - `VITE_TURNSTILE_SITE_KEY` = your public Cloudflare Turnstile Site Key
     - `TURNSTILE_SECRET_KEY` = your private Cloudflare Turnstile Secret Key (store as Encrypted Secret)
   - Trigger a **Retry deployment** after adding `VITE_TURNSTILE_SITE_KEY` so Vite embeds it into `dist/`.
4. **Verify SPA Routing & Functions**:
   - `public/_redirects` (`/* /index.html 200`) serves client-side React Router routes on direct page loads.
   - `functions/api/waitlist/verify-turnstile.ts` handles `GET` and `POST` `/api/waitlist/verify-turnstile` on Cloudflare Pages Functions.
5. **Authorize Domain in Firebase**:
   - Copy your assigned `*.pages.dev` URL (and custom domain, if mapped) and add it to Firebase Console -> **Authentication -> Settings -> Authorized domains**.

---

## Local Development & Verification Commands

```bash
# 1. Install dependencies
npm install

# 2. Start Express + Vite dev server on port 3000
npm run dev

# 3. Run TypeScript static check and production build
npm run lint
npm run build

# 4. Run integer-cent bundle pricing, profit calculator & cart persistence unit tests
npx tsx src/lib/pricing.test.ts

# 5. Audit Firestore security rules syntax & patterns
npx eslint firestore.rules
```

*(Note: Live local execution of Firestore security rules against an emulator requires Java (`java`) and Firebase CLI (`firebase emulators:exec --only firestore`).)*
