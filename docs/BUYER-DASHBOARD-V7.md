# Zoorca V7 — Buyer Dashboard

Apply over the V6 client (including the V5.1 hydration fixes). This is a client-only overlay, not a full Next.js project. No environment, dependency, database, or server changes. Existing storefront routes remain available.

## Pages
- /dashboard/user — real all-time order count, verified amount spent, wishlist, recent orders/reviews, monthly order chart and order status bars; 3/6/12 month period.
- /dashboard/user/orders — paginated buyer orders; /dashboard/user/orders/[id] — V6 verified payment, order timeline, review, cancellation, delivery confirmation and receipt.
- /dashboard/user/wishlist — saved products, add to cart, remove and order.
- /dashboard/user/payments — payment history.
- /dashboard/user/reviews — paginated own reviews including moderated status.
- /dashboard/user/notifications — all/read/unread, single and bulk read, unread badge.
- /dashboard/user/profile — photo, name, phone, address, password.
- /dashboard/user/become-seller — status, private document upload and application, approved accounts directed to existing /dashboard/seller/sales until the full seller dashboard (V8).
- /unauthorized and /404 (Next not-found fallback if not already present).

The sticky site header, marquee and global footer remain visible. User role in the existing backend is `buyer`; active sellers can also use the buyer workspace, administrators cannot. Personal APIs enforce authentication and ownership on the server; the UI is not the security boundary. The dashboard query keys are scoped to account ID and cached data is removed by existing logout flow. Spending is the backend's currently verified paid GMV, not a sum of unverified or refunded orders; the graph is based on returned monthly aggregation. No fabricated analytics. Notifications display existing server events only.

## Required server endpoints (already implemented in previous server milestones)
GET /api/v1/analytics/user?months=6
GET /api/v1/reviews/me?page=1&limit=12
GET /api/v1/notifications?page=1&limit=12&status=all
GET /api/v1/notifications/count
PATCH /api/v1/notifications/:id/read
PATCH /api/v1/notifications/read-all
Existing V6 account, order, wishlist, payment, review and application APIs remain unchanged.

## Install (PowerShell)
Stop npm run dev with Ctrl+C. Download the ZIP to Downloads. In client:
```powershell
cd C:\zoorca-marketplace\zoorca_client
git status
Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\zoorca-buyer-dashboard-v7.zip" -DestinationPath . -Force
npm run build
npm run dev
```
Back up any uncommitted custom edits before extracting; matching files are replaced. Nothing deletes unrelated files. Preserve .env.local and installed dependencies. Existing shadcn Button and Input components required.

## Local acceptance checklist
- Build succeeds; log in as buyer. Dashboard shows data for this account only and no console hydration warnings.
- Switch between 3/6/12 month charts; verify totals against backend. Zero activity has an empty/zero state.
- Open orders, payment history, wishlist, reviews, notifications and profile. Verify mobile sidebar toggle, tab navigation and dark mode. Navigate to a different user's order: no protected details.
- Mark one notification read then all read; unread badge updates. Test error and empty states; refresh page and log out. Signed-out dashboard prompts login; login returns to original dashboard path. Admin or banned accounts cannot access buyer dashboard.
- Seller application approval may require signing in again because the backend revokes existing sessions. Approved seller directs to sales workspace until V8.
- Verify footer link to https://www.anastechsolutions.com, desktop and mobile.
- Payment gateway tests still require configured sandbox credentials and browser.

## Offline validation (this delivery)
6 new Node model/mock authenticated API tests passed; strict TypeScript check for schema/services/test passed. TS/TSX parser and local source import audit across reconstructed client checked 92 files and 277 local imports; reconstructed snapshot lacks two existing shadcn components Button and Input, which must remain in your installed project. Full Next.js production build and live browser verification must be performed on the actual installed client. Optional rerun from client: `npx tsx --test tests/buyer-dashboard.test.ts` (tsx is a development runner; no dependency change required for the app).

## Git
Stage and commit only after the build passes; see chat commands. No server commit needed. V8: approved seller full dashboard, listing CRUD, sales/purchases, pending status, analytics and seller profile.
