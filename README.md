# Our Cart

A shared wishlist for two. Add a product link (or share one from your iPhone) and the app
fills in the photo, brand and price from the shop's page. Heart what you love, mark things
bought, and see each other's picks live.

## Deploy (Vercel, free)

1. Sign in at https://vercel.com with GitHub and **Import** this repository.
2. Before the first deploy, open **Environment Variables** and add
   `CART_PASSCODE` = a passcode you'll both use.
3. Deploy. Then in the project go to **Storage → Create → Neon (Postgres)** and connect it
   to the project. This adds `DATABASE_URL`. Redeploy once afterwards.
4. Open the site, enter your name and the passcode. The first visit creates the database
   and loads the 47 Smallable pieces.

## iPhone Share button

Open `/shortcut` in the app for step-by-step Shortcut setup. The Shortcut posts the shared
link to `/api/add` with the passcode and your name.

## Development

```
npm install
npm test        # product-page reader tests
CART_PASSCODE=dev DATABASE_URL=postgres://... npm run dev
```
