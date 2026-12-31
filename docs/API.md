# PixelMart API

The API is served by the Express app through Vercel. Successful JSON responses
use `{ "success": true, "data": ..., "message": "..." }`. Errors use
`{ "success": false, "message": "...", "code": "..." }`; internal errors do
not include stack traces. Protected routes require
`Authorization: Bearer <token>`. Missing tokens return HTTP 401 with
`code: "TOKEN_MISSING"`. Blocked accounts return HTTP 403 with
`code: "ACCOUNT_BLOCKED"`.

List endpoints return `data.items` and a `data.pagination` object:

```json
{
  "total": 32,
  "page": 1,
  "limit": 20,
  "totalPages": 2
}
```

`GET /` serves the PixelMart landing page. `GET /api/health` returns
`{ "success": true, "db": "connected" }` when MongoDB responds to a ping, or a
503 JSON error when it is unavailable.

## Public routes

| Method and path | Description |
| --- | --- |
| `GET /api/categories` | Lists active categories; accepts `page` and `limit`. |
| `GET /api/products` | Lists approved products; accepts `q`, `category`, `minPrice`, `maxPrice`, `minRating`, `fileType`, `sort`, `page`, and `limit`. |
| `GET /api/products/featured` | Newest approved products, with a six-item page. |
| `GET /api/products/trending` | Approved products sorted by sales. |
| `GET /api/products/recent` | Approved products sorted newest first. |
| `GET /api/products/:id` | Approved product detail. |
| `GET /api/products/:id/reviews` | Reviews for an approved product; accepts `page` and `limit`. |
| `GET /api/sellers/featured` | Featured approved sellers; accepts `page` and `limit`. |
| `GET /api/sellers/:id` | Public seller profile and paginated approved products. |
| `GET /api/reviews/latest` | Latest non-removed reviews; accepts `page` and `limit`. |
| `POST /api/ai/recommend` | Validates `{ "query": "..." }` and returns up to six catalog recommendations. |

Product-list sort values are `price_asc`, `price_desc`, `newest`, and
`best_selling`. `page` defaults to 1; product-list `limit` defaults to 20 and
is capped at 100. Public product results do not include private file keys.

## Buyer routes

Buyer order and stats routes require authentication and use the authenticated
user ID for ownership checks.

| Method and path | Description |
| --- | --- |
| `GET /api/buyer/stats` | Buyer dashboard aggregates. |
| `GET /api/buyer/orders` | Paginated order history. |
| `GET /api/buyer/orders/:id` | An order belonging to the authenticated buyer. |
| `GET /api/downloads/:orderId/:productId` | Short-lived download URL for a paid order owned by the buyer. |
| `POST /api/reviews` | Creates a review after a paid purchase. |
| `PATCH /api/reviews/:id` | Updates the authenticated buyer's review. |
| `DELETE /api/reviews/:id` | Deletes the authenticated buyer's review. |
| `POST /api/seller-applications` | Submits a buyer's seller application. |
| `GET /api/seller-applications/mine` | Lists the authenticated user's applications. |
| `GET /api/me` | Gets the authenticated user's profile. |
| `PATCH /api/me` | Updates allowed profile fields. |

Reviews can only be created for products present in a paid order, and one
buyer may have one review per product. Review reads are public through
`GET /api/reviews/latest` and `GET /api/products/:id/reviews`.

The buyer stats payload is:

```json
{
  "totalPurchases": 4,
  "totalSpent": 120,
  "downloadable": 6,
  "reviewCount": 2,
  "recent": [
    {
      "orderId": "order-id",
      "total": 30,
      "currency": "usd",
      "createdAt": "2025-01-15T00:00:00.000Z",
      "items": [
        {
          "productId": "product-id",
          "name": "Product name",
          "fileType": "PSD",
          "price": 30
        }
      ]
    }
  ]
}
```

`totalPurchases` counts paid orders, `downloadable` counts purchased order
items, and `recent` contains at most five paid orders. Monetary values are
aggregated from stored paid-order totals.

## Seller routes

Seller routes require authentication and an approved seller application.
Product, sales, earnings, and review queries are scoped to the authenticated
seller.

| Method and path | Description |
| --- | --- |
| `GET /api/seller/stats` | Seller dashboard aggregates. |
| `GET /api/seller/products` | Paginated seller products in all statuses. |
| `POST /api/seller/products` | Creates a product submission. |
| `GET /api/seller/products/:id` | Gets an owned product. |
| `PATCH /api/seller/products/:id` | Updates an owned product. |
| `DELETE /api/seller/products/:id` | Archives an owned product. |
| `POST /api/seller/upload-url` | Creates an upload URL and opaque `uploadId` for the seller's storage prefix. |
| `GET /api/seller/sales` | Paginated paid sales for the seller. |
| `GET /api/seller/earnings` | Seller earnings and 12-month history. |
| `GET /api/seller/reviews` | Reviews for the seller's products. |

Seller stats return the following `data` shape. `counts` is keyed by product
status; `monthly` is zero-filled for the latest 12 calendar months.

```json
{
  "counts": {
    "pending": 3,
    "approved": 8,
    "rejected": 1,
    "archived": 1
  },
  "totalSales": 12,
  "earnings": 540,
  "avgRating": 4.5,
  "monthly": [
    { "month": "2025-01", "sales": 2, "earnings": 90 }
  ],
  "topProducts": [
    {
      "productId": "product-id",
      "name": "Product name",
      "sales": 5,
      "gross": 250,
      "net": 225
    }
  ]
}
```

`monthly` contains exactly 12 rows, including zero-sales months. `totalSales`
and monthly sales count paid order line items. `earnings` and monthly earnings
are seller net amounts after commission.

Use the returned `signedUrl` to upload the file, then send the corresponding
`uploadId` when creating or updating a product. Product responses omit storage
keys and credentials. Existing clients may still submit a seller-owned
`fileKey` for backward compatibility, but the API never returns it.

## Admin routes

Admin routes require authentication and the admin role.

| Method and path | Description |
| --- | --- |
| `GET /api/admin/stats` | Admin dashboard aggregates. |
| `GET /api/admin/users` and `GET /api/admin/users/:id` | Lists or retrieves safe user profiles. |
| `PATCH /api/admin/users/:id/role` | Changes a user's role; the last active admin cannot be demoted. |
| `PATCH /api/admin/users/:id/block` and `/unblock` | Blocks or unblocks a user; the last active admin cannot be blocked. |
| `GET /api/seller-applications` | Paginated seller applications. |
| `PATCH /api/seller-applications/:id/approve` and `/reject` | Reviews a pending seller application. |
| `GET /api/admin/products` and `GET /api/admin/products/:id` | Lists or retrieves products for moderation. |
| `PATCH /api/admin/products/:id/approve`, `/reject`, and `/archive` | Moderates a product. |
| `DELETE /api/admin/products/:id` | Deletes a product. |
| `GET /api/admin/orders` and `/payments` | Lists orders and payment records. |
| `GET /api/admin/reviews` and `DELETE /api/admin/reviews/:id` | Lists or removes reviews. |
| `/api/admin/categories` | Category CRUD and status toggles. |

The admin stats `data` shape is:

```json
{
  "totalUsers": 20,
  "sellers": 5,
  "buyers": 14,
  "products": 38,
  "pendingApprovals": 5,
  "orders": 34,
  "grossRevenue": 1240,
  "monthlyRevenue": [
    { "month": "2025-01", "revenue": 100 }
  ],
  "registrations": [
    { "month": "2025-01", "registrations": 2 }
  ],
  "categoryDistribution": [
    { "slug": "ui-kits", "name": "UI Kits", "productCount": 5 }
  ]
}
```

`pendingApprovals` combines pending product submissions and pending seller
applications. `grossRevenue` sums paid order totals. `monthlyRevenue` and
`registrations` each contain 12 zero-filled calendar months. Category
distribution counts products by category slug.
