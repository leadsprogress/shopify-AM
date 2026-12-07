# Amulya | Everyday Essentials — Hostinger build

This is a Node.js / Next.js deployment copy of the Amulya storefront. The original ChatGPT Site and its live records are not modified.

## Data and media

The storefront API is proxied to the existing Amulya production backend (`https://amulya-medicals.leadsprogres.chatgpt.site`). Products, orders, customer accounts, CMS settings and media therefore remain in the existing Cloudflare D1/R2 storage. This package does not migrate that database or uploaded media into Hostinger; it keeps the same backend so existing records and workflows remain available.

To point this copy at a different compatible backend, configure `AMULYA_BACKEND_ORIGIN` in the Node.js app environment.

## Build

- Node.js 22.13 or later
- Install: `npm install`
- Build: `npm run build`
- Start: `npm run start`

The Hostinger plan must support managed Node.js apps. The current account could not be connected from this session, so this package has not been deployed or tested on a Hostinger server.

Product and catalogue images are kept in `asset-bundles/` in GitHub and are restored into `public/` automatically by the build script.
