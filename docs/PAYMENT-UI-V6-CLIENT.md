# Zoorca V6 client — sandbox payment & order lifecycle

Base: V5 commerce. Includes V5.1 hydration/duplicate-key fix so the files remain consistent even if you missed that hotfix. Requires the accompanying V6 server patch.
- Checkout shipping form creates a single unpaid demo reservation and goes to the existing order detail. The buyer explicitly chooses Stripe (test cards) or SSLCOMMERZ (provider-offered test channels such as bKash/Nagad/cards). Both gateway and client start are test-only; actual channel availability depends on the configured sandbox.
- /payment/[orderId]/result shows only backend order and payment status. Auth redirect returns to this route safely. One authenticated provider verification is requested for a pending return; manual Verify button and Refresh status available. Never trusts browser outcome.
- /payments displays provider, transaction reference, amount, status, order link.
- /dashboard/seller/sales and /dashboard/seller/sales/[id] are approved-seller-only, real received order detail and shipping action (confirmed + paid only).
- /orders and /orders/[id] include real order timeline, receipt text download for verified paid orders, buyer delivery confirmation after shipped, and review form only if server allows. Existing reviews shown; no duplicate reviews.
- An SSL attempt cannot be opened again or switched to Stripe; unconfirmed expiry/cancel remains protected until verified. Stripe resume uses existing provider claim. Normal cancellation only before attempt, or verified Stripe expiry. No automatic payment initiation or client-trusted amount. Refund/admin-specific UI remains later.
- Complete dashboard shells/overviews, My Reviews dashboard, seller listing CRUD, admin operations and remaining assignment-compliance gaps are next phases, not implemented in this overlay.

## Install
Stop both development servers first. Extract zoorca-payment-v6.zip **once into C:\zoorca-marketplace** (the shared parent, NOT inside a client/server folder). It includes zoorca_client/ and zoorca_server/ directory overlays. Existing .git, .env, .env.local, node_modules and packages remain unchanged. Do not delete untracked work. Server first: npm run build and npm run dev. Client: keep NEXT_PUBLIC_API_URL pointing to that updated demo backend; set the following in existing .env.local only when testing on isolated sandbox DB:
NEXT_PUBLIC_SANDBOX_CHECKOUT_ENABLED=true
NEXT_PUBLIC_SANDBOX_PAYMENTS_ENABLED=true
Restart client after environment changes. For local PC, NEXT_PUBLIC_API_URL=http://localhost:5000. Never use these flags against commercial inventory or real payment credentials. Do not commit .env.local.

## Manual demo acceptance (must be done on your PC)
1. npm run build, then npm run dev. Use available demo listing, demo buyer, synthetic shipping data. Check guest Login or Register returns to checkout.
2. Reserve -> Order details -> select gateway -> tick sandbox acknowledgement -> Pay now. Verify actual gateway is the intended Stripe test/SSL sandbox and amount equals server order. Never enter real card/PIN/OTP. If checkout returns no URL or fails/timeouts, inspect payment status rather than open a second order.
3. Test one successful Stripe sandbox purchase and one distinct SSL sandbox purchase (if offered, test bKash/Nagad with separate valid demo listings). The gateway returns to frontend result route; verify backend data confirms status. If IPN/webhook is inaccessible locally, click Verify payment status. Never mark success from callback URL.
4. Test abandoned/cancelled Stripe; verify cancellation only after provider-confirmed expiry. For existing SSL attempt, never create a new session or switch gateway; verify and escalate a protected reservation if necessary.
5. Check My Orders and Payment history. Try invalid order IDs; another buyer's order must not display.
6. Log in as the specific approved demo seller for the paid listing; visit /dashboard/seller/sales. Confirm shipment, then log in as buyer; Mark as delivered only when received (simulated in isolated demo), then leave one review. Verify second review is blocked. Download test receipt (plain text, not PDF; no commercial invoice).
7. Check guest, pending seller, and other seller cannot access sale details. Verify desktop/mobile, console, page reloads, sticky marquee, product share and dark mode. Dashboard UI additions later.

## Verification
Strict client model/service TypeScript check passed; 75 TS/TSX source files parsed and 203 local imports resolved (pre-existing shadcn button/input excluded because installed on your PC). Six client model/mock API tests passed. Server production TypeScript build, four new return tests plus 36 existing offline payment validation tests passed. Actual Next build, browser UI and gateway reconciliation against YOUR Atlas/sandbox were not run here. Run manual acceptance before committing.

## Git after actual build and testing
Server first (see server docs), then:
git status --short
git add -- src docs/PAYMENT-UI-V6-CLIENT.md tests/payment
git diff --cached --name-only
git commit -m "feat(checkout): integrate sandbox gateways and order fulfillment"
git push origin main
git rev-list --count HEAD
Do not stage .env.local, secrets, or generated .next files.
