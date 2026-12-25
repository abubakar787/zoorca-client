# Zoorca V3.3 — reliable category hero, persistent ticker, social product sharing

## Install (client only)
This overlay builds on the existing v2.1 storefront, photo catalog, mega-menu and v3.2. Stop the frontend development server and commit or back up the current client files first. Do not overwrite your .env.local or package.json. If you changed the files in this overlay yourself, merge the changes rather than replacing your custom work.

```powershell
cd C:\zoorca-marketplace\zoorca_client
Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\zoorca-v3.3-hero-and-social-share.zip" -DestinationPath "C:\zoorca-marketplace\zoorca_client" -Force
npm run build
npm run dev
```

No new dependency, database seed, backend restart or server-side Git commit is needed for this patch. Keep the backend running for local product data.

## Hero and global announcements
- Up to **five newest approved, photo-bearing listings per category**, then next category. Five categories yield up to 25 distinct products; only available eligible products appear. The current demo photo feed may contain 5+5+3+3+3 = 19 eligible slides. Old text-card fixtures excluded; a category editorial fallback is shown when there are no photo listings.
- Five-second rotation, five different coordinated transitions, real primary photo with explicit dimensions, two clickable upcoming previews, category tabs, controls, pause on hover/focus, off-screen/hidden and reduced-motion support.
- Order Now opens product details with an order intent (not a completed order); Browse Category, Explore Listings and Start Selling remain.
- Header and the real product-update ticker share a single sticky wrapper. Ticker appears on every root-layout route and hides if no real updates are available.
- Actual product photo load errors are handled without substituting a different product.
- Product detail gallery keeps object-contain and explicit dimensions; zoom and image selection retained.

## Social product sharing
Product details have a dedicated share panel: Facebook, WhatsApp, LinkedIn, X, native share menu and Copy Link (clipboard fallback). No login required. Native sharing varies by device and installed apps; Instagram does not have a universal direct web-share composer.

The server route reads the existing public listing endpoint and creates per-product canonical, Open Graph (og:title / og:description / og:image / og:url) and Twitter large-image metadata. A publicly accessible HTTPS product photo is selected directly from the product's actual gallery; the brand image is used only when no valid product photo exists. Title (including demo label where present), description, condition and price reflect the public listing. Public list API authorization rules are unchanged; missing/unavailable listings are not advertised with product metadata.

### Local environment (keep existing API configuration)
```dotenv
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### Production Vercel environment (set exact deployed URLs, do not copy placeholders as values)
```dotenv
NEXT_PUBLIC_API_URL=https://your-actual-deployed-backend
NEXT_PUBLIC_SITE_URL=https://your-actual-deployed-frontend
```

The frontend URL is **not** the backend API URL. Set NEXT_PUBLIC_SITE_URL to the final public HTTPS frontend/domain and redeploy. Vercel's production project URL is a server fallback when available. The website must be publicly reachable without auth/protection, and the R2 photo must permit anonymous fetch. Localhost is not reachable by social crawlers; network buttons are visible but disabled locally (Copy Link works). On public deployment, inspect a real product's HTML with a crawler user-agent and verify og:title, og:image, og:url and twitter:card, then use social platform link preview/debugger to re-scrape. Preview crops, caching and WebP support vary by platform; no external service preview is guaranteed until live verification. Do not share demo data as actual commercial inventory.

## Verification and remaining assignment work
- Pure hero model strict typecheck and automated fixture cases: pass (25 max, actual counts, no duplicates, no fabricated items, valid categories and order intent).
- Pure sharing model strict typecheck and tests: pass (public origins, safe HTTPS media, canonical URLs, Bengali text and special character encoding, OG/Twitter metadata and fallback).
- All changed TS/TSX files: syntax parse pass. Archive integrity checked.
- Full Next production compile and browser/R2 runtime checks **not executed in the available scratch environment**: full installed client dependencies and local browser executable unavailable. Actual live social-platform scraping not executed.

Assignment SRS mapping: PUB-03 (homepage), UPD-01 (current announcements), PUB-04 (public details), NFR-01 (responsive/accessibility) are advanced, not certified complete. Sharing is an extra product requirement. Existing backend is retained. Mandatory remaining frontend work includes full IAM account flows, role-gated dashboards, seller applications and listing CRUD, reviews/views, real cart and checkout/payment return, wishlist, notifications, analytics, error/empty states, PWA, QA, deployment, README and required meaningful client/server commit counts. Do not label checkout as active until end-to-end verified.
