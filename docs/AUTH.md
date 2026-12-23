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
