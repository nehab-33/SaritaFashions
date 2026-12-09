# Sarita Fashions | Ethnic Couture

A modern, mobile-first boutique e-commerce web application & PWA for Indian ethnic couture—crafted with a Google Material You (M3) warm rose aesthetic, real-time Cloud Firestore synchronization, zero-fee UPI QR + Cash on Delivery checkout, and a dedicated `/admin` operations dashboard.

---

## Features

### Storefront (`/`)

- **Curated Catalog & Live Search:** Browse sarees, bridal lehenga sarees, and suits/dresses with instant category filtering and keyword search across fabric, craft, color, and title.
- **Interactive Product Cards & Quick View:** Multi-angle swipeable/draggable image carousels, custom tailoring add-ons (blouse stitching & fall/pico edging), wishlist saving, and direct WhatsApp stylist consultation.
- **Flexible Checkout & Order Tracking:**
  - Dynamic **UPI QR** checkout (`upi://pay`) with payment reference/UTR submission (no handling fee) and **Cash on Delivery (COD)** support, with admin-configurable delivery charges.
  - Real-time **5-step My Orders tracker** (`Order Confirmed` &rarr; `Stitching & Packing` &rarr; `Dispatched / Shipped` &rarr; `Out for Delivery` &rarr; `Delivered`) with courier partner & one-tap **Copy AWB** support.
- **Google 1-Tap Sign-In + Mobile Sync:** Firebase Google OAuth with mandatory 10-digit delivery phone setup on first login, syncing customer profiles, saved delivery addresses, shopping bag, and wishlist in Cloud Firestore.
- **Installable PWA:** Web app manifest (`public/manifest.webmanifest`), maskable & circular app icons, and service worker (`public/sw.js`) for offline shell support.

### Boutique Admin Operations (`/admin`)

- **Firebase Email/Password Auth:** Protected by server-verified Firebase Authentication (`VITE_ADMIN_EMAIL` whitelist; supports username or full email sign-in).
- **Overview Dashboard:** Gross revenue, active fulfillments, pending UPI verifications, live stock counts, and Firestore connection status.
- **Orders & Dispatch:** Search and filter (`All`, `Unverified UPI`, `COD`, `Active`, `Delivered`, `Cancelled`), verify UPI UTR transfers, update fulfillment stages, and attach courier name + AWB tracking numbers.
- **Catalog & Stock Control:** Add new outfits with **AI Auto-Fill (Photo or Product Link via Groq &rarr; OpenRouter &rarr; Gemini)**, Cloudinary photo upload/mirroring, inline price/photo editing, `In Stock` / `Sold Out` toggles, and Firestore deletion.
- **Customers Directory:** View registered customers, saved delivery addresses, active bag/wishlist counts, and lifetime spend.
- **Store & UPI Settings:** Update UPI VPA, merchant display name, and stylist WhatsApp number dynamically across the storefront with live test QR preview.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, CSS custom properties (Material You M3 palette, `Playfair Display` & `Plus Jakarta Sans`), pure inline SVG icons
- **Backend & Database:** Firebase Authentication & Cloud Firestore (`firebase` v13, Spark free tier)
- **Serverless Alerts:** Netlify Functions (`netlify/functions/telegram-order.js`) for Telegram order notifications
- **Tooling & Hosting:** Oxlint, Prettier, Netlify (`netlify.toml`)

---

## Project Structure

```text
│   └── functions/
│       ├── analyze-product.js  # Auth-protected AI Product Auto-Fill (Groq -> OpenRouter -> Gemini)
│       └── telegram-order.js   # Serverless Telegram order notification handler
├── public/
│   ├── icons/                  # PWA manifest icons (192, 512, maskable-512)
│   ├── images/                 # Brand logo (product photos hosted via Cloudinary CDN)
│   ├── manifest.webmanifest    # PWA configuration
│   └── sw.js                   # Service worker (network-first navigation, static cache)
├── src/
│   ├── components/             # Storefront UI, drawers, modals, AdminDashboard, Icon
│   ├── config/storeConfig.js   # Env-driven defaults & WhatsApp URL helper
│   ├── data/                   # Order tracking stages
│   ├── services/
│   │   ├── aiProductService.js # Client helper for AI Photo/Link product auto-fill
│   │   ├── cloudinaryService.js # Unsigned Cloudinary photo upload & auto WebP optimization
│   │   ├── firebase.js         # Firebase App, Google OAuth, Admin Email/Password Auth
│   │   ├── firestoreService.js # Real-time Firestore sync (products, orders, customers, settings)
│   │   └── telegramService.js  # Order alert formatting & dispatch
│   ├── App.jsx
│   └── index.css               # Material You tokens & responsive desktop/mobile styles
├── firestore.rules             # Role-scoped Cloud Firestore security rules
├── netlify.toml                # Build config, SPA redirects & PWA header rules
└── .env.example                # Environment variable template
```

---

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env` and fill in your values:

   ```env
   # Boutique Defaults & Admin Identity
   VITE_BOUTIQUE_UPI_ID=your_upi_id@bank
   VITE_BOUTIQUE_MERCHANT_NAME=Sarita Fashions
   VITE_BOUTIQUE_PHONE=91XXXXXXXXXX
   VITE_ADMIN_EMAIL=admin@saritafashions.com

   # Firebase Web Config
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...

   # Cloudinary Free Image CDN (optional for direct uploads in /admin)
   VITE_CLOUDINARY_CLOUD_NAME=...
   VITE_CLOUDINARY_UPLOAD_PRESET=...
   ```

3. **Start the development server**

   ```bash
   npm run dev
   ```

---

## Firebase Console Setup

1. **Authentication:** Enable **Google** (for customers) and **Email/Password** (for `/admin`). Create your admin user in **Authentication &rarr; Users** matching `VITE_ADMIN_EMAIL`.
2. **Cloud Firestore:** Create a Firestore database, then open the **Rules** tab and publish the contents of [firestore.rules](firestore.rules). _(Update the admin email inside `isAdmin()` if you customize `VITE_ADMIN_EMAIL`.)_

---

## Deploying to Netlify

The repository includes `netlify.toml` configured for Vite builds (`dist`), SPA fallback routing (`/* -> /index.html`), PWA headers, and Netlify Functions.

Set these **Environment Variables** in your Netlify dashboard:

- **Client-side (`VITE_*`):** Same public Firebase & storefront variables from `.env` (`VITE_FIREBASE_*`, `VITE_ADMIN_EMAIL`, `VITE_BOUTIQUE_*`).
- **Serverless only (do NOT prefix with `VITE_`):**
  - `TELEGRAM_BOT_TOKEN`
  - `TELEGRAM_CHAT_ID`
  - `GROQ_API_KEY` _(AI Auto-Fill priority 1)_
  - `OPENROUTER_API_KEY` _(AI Auto-Fill fallback 2)_
  - `GEMINI_API_KEY` _(AI Auto-Fill fallback 3)_

Keep `VITE_TELEGRAM_BOT_TOKEN`, `VITE_TELEGRAM_CHAT_ID`, and all AI keys off `VITE_*` prefixes so tokens/keys remain strictly server-side inside Netlify Functions. To test AI Auto-Fill locally, run `npx netlify dev`.

---

## Available Scripts

| Command                | Description                              |
| :--------------------- | :--------------------------------------- |
| `npm run dev`          | Start Vite local development server      |
| `npm run build`        | Build production bundle into `dist/`     |
| `npm run preview`      | Preview the production build locally     |
| `npm run lint`         | Run Oxlint checks                        |
| `npm run format`       | Format codebase with Prettier            |
| `npm run format:check` | Check formatting without modifying files |
