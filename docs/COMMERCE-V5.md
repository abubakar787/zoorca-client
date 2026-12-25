# Zoorca Commerce V5 — client overlay

Base: working V4.1 client (latest auth/profile navigation and category-menu repair).
No server files, .env files, credentials, node_modules, lockfile, or existing assets are included or overwritten.

## Features
- Shopping cart with navbar count, item removal, seven-day per-item expiry, cross-tab updates, a 20-listing cap and no persisted prices or personal information.
- Product detail purchase actions, direct hero checkout links, real server-backed favorites with paginated wishlist and unavailable-item removal.
- Authentication-required checkout and safe internal return after login/register.
- Demo-only checkout using the existing order API, with validated Bangladesh shipping address and a UUID request ID. No client-supplied price, quantity, currency, or payment success. When an order submission cannot be confirmed, check history before attempting a new one.
- Buyer order history/details, real backend statuses and cancellation of an unpaid reservation, with server verification.
- Existing brand, responsive layouts, product image gallery, sticky marquee and social sharing retained.

## Important scope
Assignment inventory is one listing / one unit. The cart can save multiple distinct listings, but checkout is per listing. Sizes/colors are descriptive, not SKU inventory. A combined multi-seller cart transaction, quantity inventory and variant selection need a later server/data migration.
This is a noncommercial academic test. V5 does NOT initiate payment, use live payment credentials, or mark orders paid. V6 will integrate the existing payment initiation and verified reconciliation APIs. Any reservation is a real database write, not a mock display; only enable this on an isolated demo database populated with synthetic demo users and demo-tagged listings. The client flag is a UI guard, not a backend security boundary. Do not enable this flag against a live business database.

## Install (PowerShell)
Stop the previously running client dev server with Ctrl+C. In your existing client project root:
```powershell
cd C:\zoorca-marketplace\zoorca_client
Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\zoorca-commerce-v5.zip" -DestinationPath "." -Force
npm run build
npm run dev
```
The ZIP has src/, docs/, tests/ at its root. Keep your existing .env.local, package.json, node_modules, and .git. No extra production dependency is needed.

To test database-backed reservations, first confirm that the backend runs against an isolated demo database, not production. Keep existing API URL if it is that isolated demo backend; otherwise configure a local demo backend via NEXT_PUBLIC_API_URL=http://localhost:5000. Ensure health and auth work. Add in existing **client** .env.local (only in a demo environment):
```dotenv
NEXT_PUBLIC_SANDBOX_CHECKOUT_ENABLED=true
```
Restart client dev server after changing env. Set false or omit outside the demo. Do not commit .env.local.

## Manual acceptance checklist (run on your client + demo API)
1. Production build must pass. Open home, product details, /cart, /wishlist, /checkout, /orders. Verify desktop/mobile layout, dark mode and header ticker.
2. Add two different available demo listings. Header count becomes 2. Adding the same listing cannot create a duplicate. Reload and verify persistence; open another tab and test updates. Remove one.
3. Guest: wishlist save asks login, order now asks login/register and returns to intended checkout. Confirm no API reservation happens before explicit submit.
4. Sign in with a **demo buyer**. Save/remove a favorite; reload and verify server persistence. Sign out and sign into a different demo account; wishlist must be separate.
5. Demo buyer + demo server: select demo listing, fill synthetic shipping fields, acknowledge demo and reserve. My orders should show real pending order and pending payment, not paid. Review order status, cancel and verify the product becomes available again. Check My orders first if response is interrupted.
6. Confirm checkout is disabled when the flag is off, non-demo listing selected, own listing, or admin. Confirm unavailable listing cannot be reserved.
7. Run browser console/network checks and npm run build before committing.

## Verification performed before delivery
- 65 TS/TSX source files syntax-parsed with esbuild on reconstructed V4.1 + V5 source.
- 169 local imports resolved, excluding 2 pre-existing shadcn primitives (button/input) installed in the actual client.
- Strict TypeScript check passed for models + API service + account model, using existing zod/types.
- 7 model tests and 2 mocked API integration tests passed.
- Actual full Next production build, visual rendering and actual browser-to-API integration are NOT verified here (complete client dependencies and live local services are not available). Run above acceptance checks locally. The included tests may run with `npx tsx --test tests/commerce/*.test.ts` if tsx is installed; the delivery tests were bundled using esbuild and executed using Node's test runner.

## Git (after successful build and review)
```powershell
git status --short
git add -- src docs/COMMERCE-V5.md tests/commerce
git diff --cached --name-only
git commit -m "feat(commerce): integrate cart wishlist and single-listing checkout"
git push origin main
git log --oneline -5
git rev-list --count HEAD
```
Do not stage secrets, .env.local or generated .next files. No server commit is necessary for this client-only overlay. Meaningful client commit count increases by one.
