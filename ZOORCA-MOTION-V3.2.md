# Zoorca Global Marquee + Compact Motion Hero V3.2

## Install this client-only overlay
This update builds on the existing v2.1 / photo catalog v3 / dynamic hero v3.1 client. Keep all previous product data, providers, nav, and backend.

Commit or back up your local frontend files first. Stop the frontend dev server (Ctrl+C) and extract directly into your existing client root:

```powershell
Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\zoorca-global-marquee-motion-v3.2.zip" -DestinationPath "C:\zoorca-marketplace\zoorca_client" -Force
cd C:\zoorca-marketplace\zoorca_client
npm run build
npm run dev
```

Changed files: root app layout, home page composition, hero, ticker component; includes unchanged hero-slides model and a separate ticker stylesheet. Does not modify the navigation header, product API, package files, auth, globals.css or backend. If you customized root layout or homepage, merge the small ticker relocation rather than overwriting your extra changes.

## Features
- Real latest arrivals/announcements marquee appears immediately below the navigation on every route sharing the root layout. Single instance (removed from homepage). It scrolls with the page; navigation remains sticky as before.
- Loop, real feed links, pause/resume, pause on hover and focus; reduced-motion users get scrollable static feed.
- Compact category selector row, reduced hero vertical padding, media capped at roughly 310 CSS pixels on desktop and 230 on mobile. Long titles limited to two lines; full title in tooltip/details. Original brand colors and fonts stay.
- Five-second autoplay with five alternating product transitions: left/right glide, vertical rise, scale-and-reveal, diagonal/tilt. Text motion is coordinated with the product. Previous/next, dots, category selection, pause/resume, progress.
- Clicking navigation controls no longer permanently halts autoplay. Hover/focus over changing product content pauses temporarily; explicit Pause remains persistent until Resume. Offscreen/hidden/reduced-motion pause. It resumes when interaction ends.
- Up to ten current approved photo-bearing listings, using existing category API. Old text-card fixtures are excluded and category fallback slides are used when no valid product is available. Actual user photos will surface once the earlier catalog import is successful.
- Order Now opens product details with an order intent. Checkout remains pending; no order or payment is submitted by this update.

## Checks
TSX syntax check passed; the unchanged selection model passed its existing synthetic data tests. Structural checks confirm one root-level ticker and no duplicated homepage ticker. Full Next.js production build, actual API/R2 display and browser interaction must be verified locally after applying.
