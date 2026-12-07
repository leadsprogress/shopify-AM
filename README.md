# Amulya | Everyday Essentials — Hostinger copy

This is the Node.js deployment copy of the Amulya storefront, prepared from the existing site source.

## Data connection

The app forwards `/api/*` requests to the existing production Amulya backend at `https://amulya-medicals.leadsprogres.chatgpt.site`. Existing product, customer, order, CMS and analytics data, plus uploaded media, remain in the current Cloudflare D1/R2 services. This package does not copy those records into a Hostinger database. Set `AMULYA_BACKEND_ORIGIN` in the app environment only if the backend origin changes.

## Hostinger Node.js app

- Node.js 22.13 or later
- Install dependencies: `npm install`
- Build: `npm run build`
- Start: `npm run start`

The app should be configured as a managed Node.js application. This package has passed a local Next.js production build. It has not been deployed to Hostinger because a Hostinger account connection is not available in this session.

The product and catalogue images are stored in `asset-bundles/` and restored to `public/` automatically when `npm run build` or `npm run dev` runs.
