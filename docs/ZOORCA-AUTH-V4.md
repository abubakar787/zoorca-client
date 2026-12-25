# ZOORCA frontend V4 · Authentication and account management

## Scope
Install over the existing V3.3.1 storefront (with mega menu, sticky marquee, product gallery, social sharing, and existing fonts/providers). This patch intentionally leaves the storefront layout, hero, cart, backend, .env.local, node_modules, package.json and product data alone. It replaces the prior login/register placeholders and the existing layout site header. If you made extra changes to site-header.tsx, merge the AccountNavigation component rather than discarding those changes.

### Local installation
Stop the client dev server (Ctrl+C). Back up/commit prior client changes. In .env.local preserve other variables and modify/add these public non-secret configuration keys:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true
NEXT_PUBLIC_PASSWORD_RECOVERY_ENABLED=true
```

Only set Google and recovery flags true if that feature is configured and verified in the **running backend**. Set false if not. The recovery development backend permits sending only to the configured test-recipient inbox; test only through an authorized test account. Flags only control the frontend affordances; they do not enable backend features or grant privileges. Never put Google OAuth secrets, Better Auth secrets, database credentials, Resend keys, JWTs, real customer details or verification documents into a frontend env file or Git.

```powershell
cd C:\zoorca-marketplace\zoorca_client
Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\zoorca-auth-account-v4.zip" -DestinationPath "." -Force
npm run build
# Stop if the build fails.
npm run dev
```

Backend must be running at localhost:5000 with CLIENT_URL=http://localhost:3000 and the already tested Better Auth configuration. Use localhost consistently, not 127.0.0.1 on one origin and localhost on the other. No new NPM dependency, backend source patch, database seed or backend Git commit is needed for this overlay.

## Implemented files and functionality
- /login: email/password login with remember-me, show/hide password, generic authentication errors; optional Google with a trusted callback; safe internal return destination.
- /register: name/email/password/confirmation, profile image upload to existing R2 API; buyer/seller intent. User account starts as buyer (server's existing rule). Seller intent opens /seller/apply; no client-provided admin role or approved status.
- /account: actual API-backed protected personal details, profile image upload, editable name/phone/address, password change with revocation of other sessions; logout. Email is read-only because the current backend does not expose an email-change workflow.
- /seller/apply: real seller application, private verification image upload, existing application status, refresh and re-apply when permitted. Backend enforces seller eligibility, one pending application, approval, and private file ownership. No fake status.
- /forgot-password and /reset-password: real Better Auth recovery endpoints, generic request acknowledgement, fragment token read and cleared, no credential/token storage.
- Navbar: authenticated avatar/name and account/role-aware menu, seller application and logout; preserves category mega menu, theme, clock, phone and social links. Guest links appear after confirming no session.
- Session: Better Auth cookie with credentials included only for auth calls, short-lived JWT fetched from /api/auth/token, bearer transmitted to existing protected API only, not persisted. Account data is cleared on logout. Backend remains the authority for roles and access; UI guard is not a substitute for API authorization.

## Hosted deployment caveats (important)
Separate vercel.app projects can be cross-site and browsers can block third-party cookies. For direct Better Auth cookie sessions in production, configure public HTTPS frontend and backend domains under the same registrable domain (for example, www.zoorcafashion.com and api.zoorcafashion.com **once actually configured**), matching CORS CLIENT_URL, backend BETTER_AUTH_URL and Google's authorized callback URL; or implement a verified same-origin authentication proxy architecture before deploying. Do not expose session tokens in storage or disable auth/CSRF protections as a workaround. This patch intentionally does not change backend auth URL or payment callbacks. Hosted password recovery remains disabled until the backend's verified background email delivery requirement is satisfied (the existing server explicitly rejects recovery on Vercel without that integration). Set public feature flags for the real target deployment.

## Checks performed in source workspace
- 19 changed TS/TSX source files parsed successfully.
- Strict TypeScript check of the shared account model and API service (with the existing server's Zod and Node types) passed.
- 27 mocked HTTP exchanges passed: guest and authenticated session cases; backend forbidden and malformed responses; registration without client role; login; JWT headers; profile patch; profile image; private verification image; seller application and result; password change with revokeOtherSessions; Google OAuth allowlisted redirect; password reset; logout. Return-path, image-type, password and role policy tests also passed.
- These are contract tests, not a full Next.js production build nor a live browser/database/R2/Google/email test. The isolated source workspace does not have the client's installed Next/React dependencies or a usable browser binary.

## Local acceptance checklist before commit
1. npm run build passes; visit login/register on desktop and mobile.
2. Sign in using an existing synthetic test buyer account. Account menu shows actual name and role; refresh and verify session persists.
3. Test wrong password; no successful session should be shown. Logout; /account should require login and /seller/apply must show no protected data.
4. Create a fresh synthetic test buyer with a small test image (public profile photo). Confirm account writes and image upload. Update name/phone/address, refresh, verify saved values.
5. Register with seller intent, or use Start selling on account; submit a *synthetic* verification image, not real NID/private identity data. Confirm pending status. Revisit /seller/apply, confirm status and no duplicate submission.
6. Google login if configured: log out first, choose separate Google test account; no password-account auto-linking, per existing backend policy. Verify session and logout.
7. Recovery if configured: use the authorized local test-recipient, confirm email delivers, token is removed from URL, password changes and old sessions are revoked. Confirm invalid/expired reset link is rejected.
8. Inspect navbar sticky ticker, category dropdown and Product Details after the update; no regression.
9. Verify git status and remote; commit only after successful build and manual checks.

## Git
```powershell
git status --short
git remote -v
git check-ignore -v .env.local .env node_modules .next
git add -- src/app/login/page.tsx src/app/register/page.tsx src/app/account/page.tsx src/app/forgot-password/page.tsx src/app/reset-password/page.tsx src/app/seller/apply/page.tsx src/components/account src/components/layout/account-navigation.tsx src/components/layout/site-header.tsx src/hooks/use-account.ts src/lib/auth-model.ts src/services/account.ts docs/ZOORCA-AUTH-V4.md
git diff --cached --name-only
git commit -m "feat(auth): integrate account sessions, profile and seller application"
git push origin main
```
Ensure the staged changes contain no secrets. If working on a different branch, push that branch instead. Previous uncommitted storefront changes should be committed separately when their build is verified.

## Assignment coverage and remaining work
Advances IAM-01–04, PUB-01, SEL-01–02; full end-to-end completion not yet certified. The current server enforces its existing minimum 8-character password policy; frontend adds uppercase/lowercase requirements. Backend parity for that composition rule requires a separate reviewed server improvement if strictly required by assessment. Seller registration is intentionally a buyer account + real pending seller application, because the already secured backend grants seller privileges only after admin approval. This is not yet the final admin/seller/buyer dashboard or full assignment; cart and checkout, orders, dashboard data, reviews/wishlist, notifications, analytics, remaining error routes, PWA, README and deployment/commit counts remain. Do not mark any of those complete from this patch.
