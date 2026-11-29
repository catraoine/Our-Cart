# Our Cart

A shared wishlist for two. Add a product link (or share one from your iPhone) and the app
fills in the photo, brand and price from the shop's page. Heart what you love, mark things
bought, and see each other's picks live.

## Deploy (Netlify, free)

1. In Netlify choose **Add new project → Import an existing project → GitHub** and pick
   this repository. Netlify detects Next.js; keep the default settings.
2. Under **Environment variables** add `CART_PASSCODE` = a passcode you'll both use, then deploy.
3. Netlify DB creates a Neon Postgres database on the first deploy (it sets
   `NETLIFY_DATABASE_URL`). Open **Extensions → Neon** and **claim** the database so it is
   kept; unclaimed databases are removed after 7 days. If no database appears, add one from
   that same page and redeploy.
4. Open the site, enter your name and the passcode. The first visit creates the tables and
   loads the 47 Smallable pieces.

## iPhone Share button

Open `/shortcut` in the app for step-by-step Shortcut setup. The Shortcut posts the shared
link to `/api/add` with the passcode and your name.

## Development

```
npm install
npm test        # product-page reader tests
CART_PASSCODE=dev NETLIFY_DATABASE_URL=postgres://... npm run dev
```
