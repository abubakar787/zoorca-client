# ZOORCA Fashion & Footwear — Marketplace Client
Assignment 10 | Multi-seller marketplace for moderated new and pre-owned fashion.

## Links (complete before submission)
- Live frontend: [insert verified deployed HTTPS URL]
- Client repository: https://github.com/abubakar787/zoorca-client
- Backend repository: [verify actual server repo URL]
- Live backend: [verify deployed API URL]

## Features / acceptance
- Responsive storefront, brand categories, product search/filter/sort/pagination, latest-arrival hero and marquee, real seller stores and reviews.
- Account registration, Better Auth login/session/recovery, buyer/seller/admin dashboards, seller approval and role-based navigation.
- Cart, secure hosted sandbox checkout, payment and order history, wishlist, verified delivery reviews, notifications.
- Groq-powered Bangla/English database-grounded shopping search, actual product cards, explicit cart/order actions.
- Admin listing/category/seller moderation, announcements, transactions, analytics and consent-based sales recovery.
- App install manifest, generic offline fallback, developer credit.
- Listing model is single-unit; commercial stock variants not included. Seller approval flow differences are recorded in V12 QA report. Verify all flows before claiming assignment completion.

## Technology
Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, DaisyUI, TanStack Query, Motion, Sonner, Zod, Better Auth.

## Environment & setup
Use existing .env.local or .env.example as source of truth. Set NEXT_PUBLIC_API_URL to the verified backend origin and NEXT_PUBLIC_SITE_URL to the live public frontend URL. Preserve working Google, recovery and sandbox configuration. Optional NEXT_PUBLIC_X_PROFILE_URL only if you own a verified profile. Do not store provider secrets in NEXT_PUBLIC variables.
```
npm install
npm run dev
npm run build
npm run start
```

## Demo accounts (fill privately)
Role | Demo email | Demo password
---|---|---
Admin | [purpose-created demo admin] | [share with assessor privately]
Buyer | [synthetic buyer] | [share with assessor privately]
Seller | [approved synthetic seller] | [share with assessor privately]

Never publish real business administrator credentials. Use isolated sandbox inventory and payment credentials for testing. Include actual verified deployment URLs and meaningful commit history per assignment.

Developed by [Anas Tech Solutions](https://www.anastechsolutions.com).
