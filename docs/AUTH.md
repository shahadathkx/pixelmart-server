# Authentication and authorization

The client sends Better Auth JWTs in the `Authorization: Bearer <token>` header.
The API verifies the signature with a module-cached remote JWKS from
`AUTH_JWKS_URL` and requires the configured `AUTH_ISSUER`. JOSE also checks the
JWT time-based claims.

After verification, the token's `sub` is used only to find the matching record
in MongoDB's `user` collection. The database is authoritative for the user's
email, role, and status; role or status claims from the token are not used.
The API attaches `req.user` with `{ id, email, role, status }`. Missing users
receive `401 USER_NOT_FOUND`, and users whose database status is `blocked`
receive `403 ACCOUNT_BLOCKED`.

## Route guards

- `verifyToken` authenticates a request.
- `verifyAdmin` and `verifyBuyer` require the corresponding database role.
- `verifySeller` requires the seller role and an `approved` record for that
  user in `sellerApplications`.
- `requireOwnership(getOwnerId)` compares the owner's ID resolved from the
  request with `req.user.id`; the resolver should return a string ID.

Run authentication before role or ownership guards. Denied role and ownership
checks return `403 FORBIDDEN`; unapproved sellers return
`403 SELLER_NOT_APPROVED`.

## Route access

- Public catalog routes include active categories, approved product listings
  and details, approved-product reviews, latest reviews, featured sellers, and
  public seller profiles. Public product serializers omit private `fileKey`
  values.
- Cart, wishlist, checkout, payment verification, downloads, review writes,
  buyer order history, and buyer stats require `verifyToken`. Shopping and
  purchase endpoints use the authenticated user ID; clients cannot choose the
  buyer ID used for ownership checks.
- Seller products, reviews, stats, sales, and earnings require `verifyToken`
  followed by `verifySeller`. Seller queries are scoped to the authenticated
  seller or to their product IDs.
- Admin routes require `verifyToken` followed by `verifyAdmin`.
- `/api/webhooks/stripe` is not a bearer-token route. It validates Stripe's
  signature over the unmodified raw request body.
- `/api/ai/recommend` is public and rate-limited. It only returns currently
  approved candidate products after validating the AI-selected IDs.

Blocked database users are rejected by `verifyToken` before protected
controller logic runs.

## Current-user endpoints

Both endpoints require a valid bearer token:

- `GET /api/me` returns the authenticated user's profile from MongoDB.
- `PATCH /api/me` updates only `name`, `image`, `phone`, and `bio`. Unknown
  fields are stripped; `email`, `role`, and `status` cannot be changed here.
  At least one allowed field is required. `image`, `phone`, and `bio` may be
  set to `null` to clear them.

Successful responses use `{ success: true, data, message }`. Errors use
`{ success: false, message, code }`; token failures use `TOKEN_MISSING`,
`TOKEN_INVALID`, or `TOKEN_EXPIRED`.

`AUTH_JWKS_URL` and `AUTH_ISSUER` must be configured on the server. Keep their
values and all other credentials in environment variables.
