# Amulya | Everyday Essentials

Hostinger-ready Next.js storefront and CMS source.

## Deployment

Use Hostinger's managed Node.js application deployment with Node.js 22.13 or later. Install with `npm install`, build with `npm run build`, and start with `npm run start`.

The `/api/*` route proxies to the existing Amulya backend at `https://amulya-medicals.leadsprogres.chatgpt.site` by default. Products, orders, CMS records, accounts, analytics, and uploaded media remain in the existing backend storage. Set `AMULYA_BACKEND_ORIGIN` if that backend origin changes.

See `HOSTINGER-DEPLOY.md` for deployment notes.