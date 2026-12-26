# ZOORCA Fashion & Footwear | Marketplace Client

**A verified, multi-vendor marketplace for new and pre-owned fashion in Bangladesh.**

ZOORCA connects buyers, verified sellers and administrators in a single, role-based marketplace. Customers can discover relevant products, compare prices and conditions, save favourites, place sandbox orders and review completed purchases. Sellers manage listings and fulfilment; administrators oversee verification, moderation, transactions and marketplace performance.

Built for **Assignment 10 — CAT_0004 (Community Buy & Sell Marketplace)**, adapted to ZOORCA's original fashion and footwear brand. The current release is an academic demonstration; it does not accept real commercial payments.

## Project links

| Resource | Link / status |
| --- | --- |
| Frontend repository | [zoorca-client](https://github.com/abubakar787/zoorca-client) |
| Backend repository | [zoorca-server](https://github.com/abubakar787/zoorca-server) |
| Live website | Pending deployment — replace this cell with the verified HTTPS frontend URL before submission. |
| Live API | Pending verification — replace this cell with the deployed backend HTTPS URL. |
| Local frontend | http://localhost:3000 |
| Local API | http://localhost:5000/api/v1 |
| Developer | [Anas Tech Solutions](https://www.anastechsolutions.com) |

Repository links reflect the project repositories; confirm the actual remotes with `git remote -v`. Live links must be checked before submitting.

## Key features

### Storefront and product discovery
- Original ZOORCA visual identity, responsive navbar, category mega menu, search, footer, dark/light theme, Bangladesh time and contact shortcuts.
- Motion-based rotating hero with up to five latest eligible products per branded collection; category fallback when listings are unavailable.
- Sticky latest-arrival marquee, dynamic featured and recent listings, shop-by-category cards, how-it-works and trust sections, verified community feedback when available.
- Five primary collections: Footwear, Three Piece, Saree, T-Shirt and Panjabi. Active categories are loaded from the backend so administrators can add new collections.
- Search by title and description; backend category, price range, condition, location, size and colour filters; newest/oldest, low/high price and popularity sorting; paginated catalog.
- Four listing conditions: New, Like New, Pre-owned (Used), and Refurbished.
- Product detail gallery, price, description, seller location, sizes and colours, seller store and verified reviews.
- Product share links for Facebook, WhatsApp, LinkedIn and X, plus copy/native sharing where supported. Open Graph and large-image card metadata support previews on publicly accessible HTTPS pages; actual crawler behaviour must be verified after deployment.
- About, contact, terms, privacy, returns, custom not-found and unauthorized pages; newsletter subscription UI.

### Accounts and permissions
- Better Auth email/password registration and login; optional Google OAuth when configured.
- Buy/Sell registration: buyers start active; new seller accounts start pending and cannot create listings before approval.
- Existing buyers can apply to become sellers with business information and a private verification document. Admin can promote an active buyer to pending seller without bypassing approval.
- Role-aware profile menu, protected role dashboards, session recovery and secure logout. Password recovery is enabled only in environments with a supported delivery configuration.
- Profile name, image, phone and address management, with business settings for approved sellers.
- Loading, empty, error and confirmation states; form validation and toast feedback.

### Shopping, commerce and trust
- Persistent seven-day cart storing listing IDs and timestamps only; wishlist and favourite actions.
- Authenticated checkout with shipping details and server-authoritative availability and price.
- Stripe and SSLCOMMERZ hosted sandbox payment flows. The server verifies callbacks and owns payment/order status.
- Buyer/seller purchase history, order timeline, cancellation where eligible, shipment and receipt confirmation.
- Downloadable text receipt for verified paid orders; ratings and reviews limited to eligible delivered orders, one review per order.
- Persistent dashboard notifications for supported application, listing, verified payment and fulfilment events.
- Listings represent individual pre-owned or new items; sizes/colours are descriptive, not stock variants or multi-quantity inventory.

### Zoorca AI shopping assistant
A bilingual (English and Bangla) conversational interface backed by Groq through the Express API. It translates natural-language requests into validated catalog filters, supports refinements and shopping FAQs, and presents actual database-backed product cards with details/cart/order actions. It does not invent stock, prices or listings. Loading, no-results and graceful failure states are provided. AI keys never belong in the browser.

Example prompts:
- “Show new black shoes under BDT 2,500 in Cumilla.”
- “Show three-piece dresses under BDT 3,000.”
- “২৫০০ টাকার মধ্যে ৪২ সাইজের কালো জুতা দেখান।”

### Role-specific dashboards

| Buyer / User | Approved Seller | Administrator |
| --- | --- | --- |
| Order count, spending, wishlist and recent reviews | Listings, orders received, verified sales revenue and pending shipments | Marketplace totals, sales, monthly order/listing and approval trends |
| My orders, order details, verify receipt and leave a review | Create/edit/archive listings with images and moderation status | Search users/sellers, ban/unban, suspend/restore, seller promotion and application decisions |
| Wishlist, payment history and notifications | My sales, shipping, transactions and business profile | Categories CRUD, listing approval/rejection, feature/unfeature, archive moderation |
| Profile and seller application | My purchases with buyer features | Orders, transactions, supported refund flow, review moderation |
| Buyer dashboard remains available for eligible sellers | Pending/suspended sellers see restricted access | Scheduled product announcements, analytics and sales recovery |

### Additional business features
- **Sales recovery:** admin distinguishes order interest, active/abandoned checkout, pending or failed/expired payment, and verified conversion. Contact preparation requires scoped, withdrawable consent and eligibility; no automatic unsolicited calls or messages. Public academic demo suppresses real contact details.
- **PWA:** app manifest, brand icons, install prompt on supported production browsers, and a generic offline page. No private order/account/API response cache. Installation requires user approval; native APK and push notifications are separate future features.
- **Social and support:** public social links, quick contact and AI assistant shortcuts. Developed-by credit in the footer.
- **Data integrity:** linked categories cannot be deleted; inactive test categories can remain in history without appearing in the storefront.

## Assignment challenge traceability

| Challenge | Implementation |
| --- | --- |
| 1 — Mandatory AI | Groq-backed bilingual assistant with actual catalog search, FAQ, loading/error states and backend-only key. The assignment permits suitable alternative AI providers. |
| 2 — Advanced search | API-driven search, range/category/condition/location filtering, price/newest/popularity sorting, server pagination. Populate at least two pages in the deployed demo. |
| 3 — JWT + RBAC | Better Auth session and short-lived JWT requests; role-specific client navigation plus Express authorization and ownership checks. |
| 4 — Aggregation analytics | Three dashboard workspaces displaying backend MongoDB aggregation results for orders, sales, categories, listing statuses and seller applications. |

## Tech stack and npm packages

| Layer | Packages / technology |
| --- | --- |
| Application | `next` (16.5.3 in the supplied initial manifest), `react`, `react-dom`, `typescript` |
| Design system | Tailwind CSS 4, `daisyui`, shadcn/ui, `@shadcn/react`, `@base-ui/react`, `radix-ui`, `class-variance-authority` |
| Animation and icons | `motion`, `lucide-react`, `tw-animate-css` |
| Server-state and validation | `@tanstack/react-query`, `zod` |
| Theme and feedback | `next-themes`, `sonner` |
| Supporting UI packages in the supplied scaffold | `cmdk`, `cn`, `date-fns`, `embla-carousel-react`, `input-otp`, `react-day-picker`, `react-resizable-panels`, `recharts`, `shadcn`, `shiki`, `vaul` |
| Tooling | `@tailwindcss/turbopack`, `eslint`, `eslint-config-next`, React/Node type packages |

The current repository's `package.json` and lockfile are authoritative for exact installed versions and the complete dependency list. Later source imports include Motion, TanStack Query and Zod; do not remove existing dependencies or replace the manifest with an earlier snapshot. Better Auth, database, payment gateways, R2 and Groq are integrated through the companion API, not secret-bearing browser SDKs.

## Architecture

```mermaid
flowchart LR
  U[Buyer / Seller / Admin] --> UI[Next.js App Router]
  UI --> Q[TanStack Query and service layer]
  Q -->|HTTPS / Bearer JWT| API[Express API]
  UI -->|Cookie-backed auth session| AUTH[Better Auth]
  API --> DB[(MongoDB Atlas)]
  API --> R2[Cloudflare R2]
  API --> AI[Groq]
  API --> PAY[Stripe / SSLCOMMERZ sandbox]
```

## Main routes

| Public / account | Buyer | Seller | Admin |
| --- | --- | --- | --- |
| `/` | `/dashboard/user` | `/dashboard/seller` | `/dashboard/admin` |
| `/listings`, `/listings/[id]` | `/dashboard/user/orders` | `/dashboard/seller/listings` | `/dashboard/admin/users` |
| `/categories`, `/categories/[slug]` | `/dashboard/user/orders/[id]` | `/dashboard/seller/listings/create` | `/dashboard/admin/sellers` |
| `/seller/[id]` | `/dashboard/user/wishlist` | `/dashboard/seller/listings/[id]/edit` | `/dashboard/admin/applications` |
| `/about`, `/contact` | `/dashboard/user/payments` | `/dashboard/seller/sales` | `/dashboard/admin/listings` |
| `/login`, `/register`, `/account` | `/dashboard/user/reviews` | `/dashboard/seller/purchases` | `/dashboard/admin/categories` |
| `/become-seller`, `/seller/apply` | `/dashboard/user/become-seller` | `/dashboard/seller/payments` | `/dashboard/admin/orders` |
| `/cart`, `/checkout` | `/dashboard/user/profile` | `/dashboard/seller/profile` | `/dashboard/admin/transactions` |
| `/terms`, `/privacy`, `/return-policy` | `/dashboard/user/notifications` | `/dashboard/seller/notifications` | `/dashboard/admin/reviews`, `/dashboard/admin/product-updates`, `/dashboard/admin/sales-recovery` |

Dynamic details, payment result and unauthorized routes complement the main navigation. Checkout and private routes require the appropriate account.

## Project structure

```text
src/
  app/             App Router pages, layouts, route boundaries, metadata
  components/      Storefront, products, account, commerce, dashboards, PWA
  config/          Brand, navigation and public API configuration
  hooks/           Account/session, cart and marketplace state
  lib/             Validated models, permissions and format utilities
  providers/       Theme, query and motion providers
  services/        Typed public and authenticated API requests
  types/           Catalog and shared frontend data contracts
public/            Branding, catalog imagery, manifest, PWA icons and offline worker
tests/             Isolated logic, request and PWA regression suites
```

## Local development

Prerequisites: supported Node.js LTS, npm, Git and the running companion server.

```bash
git clone https://github.com/abubakar787/zoorca-client.git
cd zoorca-client
npm install
```

Create or maintain a private `.env.local` using the project's existing environment example. These are public, non-secret configuration values:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false
NEXT_PUBLIC_PASSWORD_RECOVERY_ENABLED=false
NEXT_PUBLIC_SANDBOX_CHECKOUT_ENABLED=false
NEXT_PUBLIC_SANDBOX_PAYMENTS_ENABLED=false
# NEXT_PUBLIC_X_PROFILE_URL=https://x.com/your_verified_handle
```

Enable optional flags only when the matching backend functionality is configured. Set both URLs to the actual HTTPS origins for a deployment. Do not place MongoDB credentials, Better Auth secrets, Groq keys, R2 secrets or payment keys in public frontend variables.

```bash
npm run dev       # http://localhost:3000
npm run build     # production build / TypeScript check
npm run start     # serve the production build
npm run lint      # if present in the current package.json
node --test tests/pwa-v12.test.cjs
```

The TypeScript logic/API suite uses the project's `@/` path alias. Use the existing test workflow or the audit's esbuild bundle runner; do not run the generated bundles in production.

## Demo accounts — assessment only

These fixed **synthetic** accounts are created by the backend demo seed when explicitly run against the isolated demo DB. Actual credentials must be verified after seeding; the passwords below are intentionally not embedded in source.

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@example.com` | Purpose-created demo admin password (provide privately to assessor) |
| Buyer / User | `buyer1@example.com` | Purpose-created demo user password (provide privately to assessor) |
| Approved Seller | `seller1@example.com` | Purpose-created demo user password (provide privately to assessor) |
| Secondary buyer / seller | `buyer2@example.com`, `seller2@example.com` | Purpose-created demo user password |

Before submission, confirm all accounts sign in on the live demo. Complete the instructor's credential requirement using the isolated demo accounts and the course-approved submission channel. Never use or disclose the permanent business admin password or real customer data.

## Deployment and release acceptance

The intended academic demo host is Vercel, with the backend deployed first and the client connected afterward. Use stable HTTPS origins, an isolated demo DB, sandbox provider configuration and a verified session/cookie strategy. Rebuild after changing public environment flags.

Release checklist:
1. Homepage, required public routes, images, two catalog pages, all filters, social metadata and responsive layout.
2. Buy/Sell registration, pending seller denial, application approval, role navigation and private-route refresh for all roles.
3. Admin CRUD/moderation, featured listings, announcements, category integrity, analytics.
4. Sandbox Stripe/SSLCOMMERZ checkout, duplicate callback protection, seller shipment, buyer delivery, unique review and notifications.
5. Groq actual product search and FAQs in both languages, no-result/error handling.
6. PWA installation on supported devices, offline fallback and no sensitive caching.
7. Actual live URLs, demo credentials and at least **20 meaningful client commits**; inspect `git rev-list --count HEAD` and real history.

### Current verification and scope
V13 offline audit recorded 41 passing frontend logic/API/PWA regression tests and syntax parsing of 164 TS/TSX source files. The original full Next.js dependencies were not present in the audit snapshot, so the actual client production build, browser visual and live deployment checks must be completed in the real repository. Do not represent these offline results as a live end-to-end pass.

The current model is an isolated marketplace demo, not a full commercial inventory/variant system. Real payments, native Android APK, web push, real-time messaging, PDF invoices, seller-sponsored promotion and price-drop alerts are not claimed as complete. Hosted password reset and production email event delivery require further integration. Generated text receipts are not PDF invoices.

## Developer
Designed and developed by **Mohammad Abubakar / [Anas Tech Solutions](https://www.anastechsolutions.com)** for ZOORCA Fashion & Footwear.

This project uses an original ZOORCA visual identity and is adapted from the Assignment 10 marketplace specification. Respect third-party package and image licenses; no proprietary marketplace UI is intentionally copied.
