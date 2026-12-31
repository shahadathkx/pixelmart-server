# PixelMart server

Express and TypeScript API for the PixelMart multi-vendor digital marketplace.
MongoDB is accessed with the native driver; request validation uses Zod.

## Local development

1. Install Node.js 20 or later and run `npm install`.
2. Copy `.env.example` to `.env` and set values for the target database and
   services. Never commit `.env` or paste secret values into source files.
3. Run `npm run dev` for local development.
4. Run `npm run build` to type-check and compile, or `npm start` to run the
   compiled server.

Environment variables are validated lazily on the first request. Missing or
invalid settings return JSON with the variable names only and are logged by
name; secret values are never logged. It uses exactly these server variable
names:

| Variable | Purpose |
| --- | --- |
| `PORT` | Local development port; defaults to `3000`. |
| `MONGODB_URI`, `DB_NAME` | MongoDB connection and database. |
| `CLIENT_URL` | Comma-separated client origins allowed by CORS; whitespace and trailing slashes are normalized. |
| `AUTH_JWKS_URL`, `AUTH_ISSUER` | Better Auth JWT verification. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Checkout sessions and webhook verification. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_BUCKET` | Private digital-product storage. |
| `GEMINI_API_KEY` | AI recommendations. |
| `COMMISSION_RATE` | Marketplace commission as a fraction from `0` to `1`; defaults to `0.1`. |

Stripe and Gemini variables are needed only when those features are enabled.

## MongoDB indexes and seed data

Indexes are deliberately not created during application startup. Run
`npm run indexes` once against the configured database. This creates product
search and lookup indexes, the unique review-per-buyer/product index, order
indexes, seller-application indexes, and the AI rate-limit TTL index.

`npm run seed` is an idempotent demo-data upsert for the configured
`MONGODB_URI` and `DB_NAME`. It creates five categories, four seller profiles,
two buyer records, 25 approved products, two paid orders, and eight reviews.
It only upserts records in its deterministic seed namespace; it does not delete
or clear other collections. Seed users are database records, not Better Auth
login accounts. Seed `fileKey` values are illustrative private paths; the
script does not upload files to Supabase, so these demo products are not
downloadable until matching assets are uploaded.

Check `.env` carefully before running the seed command, especially when it
points at a shared or production Atlas database.

## Vercel deployment

Vercel rewrites every path to `api/index.ts`, which default-exports the Express
app using the `@vercel/node` builder. Keep the legacy `builds` configuration and
do not combine it with Vercel's `functions` property. The server only calls
`app.listen` for local development. MongoDB connects on demand through a cached
promise; database failures return JSON 503 responses. The app does not depend
on local file writes, background jobs, or process memory for persistent state.
AI provider requests time out after four seconds.

The Stripe webhook endpoint is mounted before `express.json()` and uses
`express.raw()` to preserve the signature-verification body. Configure Stripe to call
`/api/webhooks/stripe` for Checkout completion, expiry, asynchronous payment,
and payment-intent failure events.

## API overview

All success responses use `{ success: true, data, message }`; errors use
`{ success: false, message, code }`. Authenticated requests send
`Authorization: Bearer <Better Auth JWT>`. Express Helmet headers, request
logging, and a MongoDB-backed limit of 300 requests per client per 15 minutes
are enabled. The AI recommendation endpoint also has a separate MongoDB-backed
limit of 10 requests per minute.

| Area | Routes |
| --- | --- |
| Health | `GET /api/health` |
| Public catalog | `GET /api/categories`, `GET /api/products`, product detail and explore routes |
| Public reviews and creators | `GET /api/products/:id/reviews`, `GET /api/reviews/latest`, `GET /api/sellers/featured`, `GET /api/sellers/:id` |
| Buyer | Cart, wishlist, checkout, payment verification, downloads, order history, and `GET /api/buyer/stats` |
| Seller | Own products and reviews, `GET /api/seller/stats`, `/api/seller/sales`, and `/api/seller/earnings` |
| Admin | User, product, category, review, order, payment, and `GET /api/admin/stats` management |
| AI | `POST /api/ai/recommend` with `{ "query": "..." }` |

Protected seller and admin routes enforce the database role and seller
approval. Buyer-owned resources are scoped to the authenticated user. Public
product and review responses do not include private `fileKey` values. Paid
downloads require ownership of a paid order and return short-lived Supabase
signed URLs.

## Production

The configured API deployment is
[`https://pixelmart-server-opal.vercel.app`](https://pixelmart-server-opal.vercel.app).
After deployment, verify CORS and authentication from PowerShell or a shell:

```sh
curl -i -H "Origin: https://pixelmart-client-ten.vercel.app" https://pixelmart-server-opal.vercel.app/api/health
curl -i -H "Origin: https://pixelmart-client-ten.vercel.app" "https://pixelmart-server-opal.vercel.app/api/products?page=1&limit=6"
curl -i -X OPTIONS -H "Origin: https://pixelmart-client-ten.vercel.app" -H "Access-Control-Request-Method: GET" -H "Access-Control-Request-Headers: authorization,content-type" https://pixelmart-server-opal.vercel.app/api/wishlist
curl -i -H "Origin: https://pixelmart-client-ten.vercel.app" https://pixelmart-server-opal.vercel.app/api/wishlist
```

The preflight should return `204` with the requested CORS headers. Wishlist
without a Bearer token should return JSON `401`. If the products response is
empty, run `npm run indexes` and then `npm run seed` against the intended
`MONGODB_URI` and `DB_NAME`; verify those settings before seeding shared data.
