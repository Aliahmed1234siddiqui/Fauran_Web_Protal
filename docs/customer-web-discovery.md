# Fauran Customer Web – Discovery Report (Step 0)

Source read: `Furan_Backend_Source/furan-backend/src` (Express 4, Mongoose 8, Socket.IO 4, Stripe, Redis) and `Furan_Admin_Portal/furan-admin` (React 18 + Vite 5 + Tailwind 3, **plain JavaScript**). Nothing was modified.

API base: `http://localhost:5000/api` (env `PORT=5000`). Envelope: `{ success, message, data }` (`utils/apiResponse.js`). List endpoints may expose `X-Total-Count`, `X-Page`, `X-Limit`, `X-Total-Pages` headers (CORS-exposed).

---

## 1. Customer auth (email + password, JWT)

| Step | Endpoint | Body | Notes |
|---|---|---|---|
| Register | `POST /auth/register` | `name,email,phone,password,role:"customer"` | Sends email OTP. |
| Verify email | `POST /auth/verify-otp` | `email,otp` | **Logs the user in** (returns tokens). |
| Resend OTP | `POST /auth/send-otp` | `email` | |
| Login | `POST /auth/login` | `identifier` (email **or** phone) + `password` | 403 if not verified / blocked. |
| Refresh | `POST /auth/refresh-token` | cookie `refreshToken` or body | httpOnly cookie, `sameSite: strict`, 30 days. Returns `{accessToken}`. |
| Me / Logout | `GET /auth/me`, `POST /auth/logout` | | |
| Forgot/reset | `POST /auth/forgot-password`, `/reset-password` | | |

Login response: `data = { user:{id,_id,customerId,name,email,phone,role,isVerified}, accessToken }`. Send `Authorization: Bearer <accessToken>`. Socket.IO uses the same JWT in `handshake.auth.token`.
**There is no login-by-OTP.** OTP is only used for email verification and password reset.

Caveat: refresh cookie is `sameSite: "strict"`; it works in dev only if web and API are same-site (localhost:5173 → localhost:5000 is same-site, OK). In production the web app and API must share a site, or the cookie needs a backend change. `CLIENT_URL` on the backend must be set to the web origin (CORS `credentials: true`).

## 2. IMPORTANT: the backend is "one store per address", not "browse many vendors"

`services/customerStore.service.js`: each saved address is assigned **one fixed nearest store** (road distance within `storeRadiusKm`, default 3 km). The customer can browse, add to cart and order **only from the store of the default address**. Enforced server-side in `addToCart`, `placeOrder`, and the `/customer/products*` routes.

Consequences for the brief:
- "Nearby vendors sorted by distance + vendor page" **is not exposed**. `findNearbyStores()` exists but is internal only.
- `GET /customer/store` returns `{ address, store, reason, attribution }` where `store = {_id, vendorId, storeName, storeLogo, storeAddress, phone, openingTime, closingTime, isOpen, rating, totalRatings, distanceKm}`; `reason` is `no_address` or `no_store_nearby` when `store` is null.
- The "one vendor per cart" rule is therefore already guaranteed by the backend (cart is per customer+vendor; only the assigned store can be added).
- Switching store = switching/adding an address (`PATCH /customer/addresses/:id/default`).

## 3. Endpoint map for the storefront

| Need | Endpoint |
|---|---|
| My store | `GET /customer/store` |
| Addresses | `GET/POST /customer/addresses`, `PUT /:id`, `PATCH /:id/default`, `DELETE /:id`. POST accepts `{addressLine,label,city,lat,lng,isDefault}`; without lat/lng it geocodes (Geoapify). |
| Address autocomplete / reverse | `GET /maps/autocomplete`, `GET /maps/reverse`, `POST /maps/geocode` (customer allowed, needs token) |
| Categories (with `productCount`, scoped to my store) | `GET /customer/categories` (`?parent=root` or `?parent=<id>`) |
| Products (my store only) | `GET /customer/products/search?q&category&minPrice&maxPrice&inStock=true&sort=newest\|price_asc\|price_desc\|name&page&limit` |
| Product detail / substitutes | `GET /customer/products/:id`, `/:id/substitutes` |
| Cart | `GET /customer/cart` (array of 0–1 carts), `POST /customer/cart {productId,quantity}`, `PUT /customer/cart/:itemId {quantity}`, `DELETE /customer/cart/:itemId` |
| Place order | `POST /customer/orders {addressId, paymentMethod:"cod"\|"stripe", items?}` (uses saved cart when `items` omitted) |
| Pay by card | `POST /payments/create-intent {orderId}` → `{clientSecret}`; webhook marks paid. `GET /payments/order/:orderId` |
| Orders / track / cancel | `GET /customer/orders?status=`, `GET /customer/orders/:id/track` → `{order, liveEta}`, `PATCH /customer/orders/:id/cancel` |
| Reviews | `POST /customer/reviews`, `GET /reviews/reviews/:targetId` |
| Notifications | `/notifications` |

Cart response (`withTotals`): `items[{_id,product:{productId,name,images,price,discountPrice,stock,unit},name,quantity,price}]`, `subtotal, minOrderAmount, maxOrderAmount, canCheckout, amountToMinimum, freeDeliveryAbove, freeDelivery, amountToFreeDelivery`, `vendor{vendorId,storeName,storeLogo}`.

IDs: the backend accepts both Mongo `_id` and own ids (`PRD…`, `VEN…`, `ORD…`) in params/body (`resolveRequestIds`).

## 4. Product / listing fields (what the 3D shelves can use)

`Product`: `productId, vendor(ref), category(ref → {categoryId,name}), name, description, images[] (string URLs), price, discountPrice (null or number; effective price = discountPrice || price), stock, unit (default "pcs"), substitutes[], masterProduct(ref), isActive, isApproved, createdAt`. `costPrice` is hidden.

`MasterProduct` (shared details; product fields follow it when `masterProduct` is set): `name, brand, unit, barcode, images[], tags[], category, suggestedPrice`.

Gaps vs. the brief:
- **`brand`, `barcode`, `tags` are NOT on the product search/detail response** – only on `MasterProduct`, and `masterProduct` is not populated by the customer product endpoints (it comes back as an ObjectId or null). Brand will be blank in the product card unless a read-only addition populates it.
- **Image URL format:** `images` is an array of full **Cloudinary** URLs (`https://res.cloudinary.com/<cloud>/image/upload/v…/furan/<id>.<ext>`), plus legacy relative `/uploads/...` paths served by the backend. For 3D textures we can request Cloudinary transforms by inserting `/upload/w_256,q_auto,f_auto/` (no backend change). Cloudinary serves CORS headers, so WebGL textures are safe; legacy `/uploads` rely on the backend's `cors("*")`/CLIENT_URL.
- `search` is **paginated** (default limit 20, **no max cap seen**), so loading a whole catalogue means paging (e.g. `limit=100`, loop on `X-Total-*`/short page). No endpoint returns "all active listings grouped by category" in one call.
- Product images for the product card: same `images[]` (full resolution); shelf textures: Cloudinary-resized.
- Default sort is `-createdAt`; `sort=name` exists. The layout algorithm sorts client-side by category then name, so this is fine.

Category: `categoryId, name, parentCategory, image, isActive, productCount`. The brief's aisle names (Atta/Daal/Chaawal, Dairy…, etc.) are data-driven; I can't see the live DB, so **I need you to confirm the real category names** (main vs sub-categories) – see questions.

## 5. Checkout, money and rules (server-authoritative)

- Prices are re-read from the DB at `placeOrder` (`product.discountPrice || product.price`); client prices are ignored. ✔ matches "never trust the client".
- Stock reserved at order placement via Redis lock + atomic `$inc` (`inventoryLock.service.js`). ✔
- Currency PKR; Stripe PaymentIntent in `pkr` (code comment: PKR support must be verified for your Stripe account).
- **Order size limits are admin settings, not 5,000:** `minOrderAmount` default 400, `maxOrderAmount` default 4000 (products total), `freeDeliveryAbove` default 0. Delivery fee = `max(100, round(distanceKm × 30))`, free-delivery rules apply. **There is no Rs 5,000 COD limit in the backend.** The only COD rule is `customer.codBlocked` (missed deliveries). The cap that actually applies is `maxOrderAmount` (it blocks cart adds). I will read limits from the cart response rather than hard-code 5,000, unless you want a separate COD limit added to the backend.
- Store must be approved, active and `isOpen` to accept orders (closed stores can still be browsed).
- Delivery fee is calculated at order time (not shown in the cart response). The web can show "calculated at checkout" and then the real fee from the created order (`order.deliveryFee`, `totalAmount`).
- Order statuses: `placed, accepted, preparing, ready, rider_assigned, picked_up, on_the_way, delivered, cancelled, delivery_failed, returned`. Cancellable: `placed…rider_assigned`. Order includes `deliveryOtp` (shown via track), `eta`, `statusHistory[]`, `paymentStatus: pending|paid|failed|refunded`.

## 6. Realtime (Socket.IO, same JWT)

Client → server: `order:join_room(orderId | ORD… | TRK…)` → ack `order:joined` / `order:join_error`; `order:leave_room`.
Server → client (customer-relevant): `order:status_update {orderId,status,…}`, `rider:location {orderId,lat,lng}`, `order:rider_arrived {orderId,arrivedAt}`, `order:cancelled`, `notification:new`. Customers are auto-joined to `user_<id>` / `customer_<id>`.

**Gap for Phase 6:** there is **no socket event for stock or price changes** (`stock`/`price` are never emitted; only `order:new`, `order_offer`, rider events). Live shelf updates would need (a) a small additive backend emit, or (b) client polling (react-query refetch, e.g. every 30–60 s + refetch on window focus). I propose (b) by default and (a) as an optional, approved addition.

## 7. Admin portal conventions (reuse, read-only)

- Vite 5 + React 18 + **JavaScript (JSX), no TypeScript**, Tailwind 3, `react-router-dom` 6, `axios`, `react-hot-toast`, `lucide-react`. ESLint 8 with react/react-hooks/react-refresh plugins (`--max-warnings 0`); no `.eslintrc` file found in the folder listing (config is in package.json scripts only), I'll add one for the new app.
- API client: axios instance, `localStorage` token, request interceptor adds Bearer, response interceptor refreshes on 401 via `/auth/refresh-token` with a queue. Env names: `VITE_API_BASE_URL`, `VITE_SOCKET_URL`.
- **Do not copy:** the admin client silently returns fake demo data on any network error (`buildDemoResponse`). A customer storefront must never fake orders/carts, so I'll write a clean client with the same refresh-queue pattern and no demo fallback.
- Currency formatter there is `Rs. 1,250` style; the brief asks for `Rs 1,250`, I'll follow the brief.
- Env names: your brief says `VITE_API_URL`; the admin portal uses `VITE_API_BASE_URL`. I'll use `VITE_API_URL` + `VITE_SOCKET_URL` as in the brief.

## 8. What is missing for the storefront / proposed additive endpoints (NOT added, awaiting approval)

Everything below is **new, read-only, additive**; no existing route or response changes.

**A. (Optional but recommended) `GET /api/customer/store/catalog`**
Behind the existing `protect + authorizeRoles("customer")` + `attachMyStore`. Returns my store's active+approved listings grouped by category in one call:
```json
{ "store": {…same as /customer/store…},
  "categories": [{ "_id","categoryId","name","parentCategory","productCount",
     "products":[{ "_id","productId","name","brand","unit","price","discountPrice","stock","images","barcode","tags","description","category" }] }],
  "generatedAt": "…" }
```
Why: avoids N paged calls, supplies `brand/barcode/tags` from `MasterProduct` (lean populate), and keeps the 3D layout deterministic. **Without it**, the web can still work: load `/customer/categories` + page `/customer/products/search?limit=100` and group client-side; brand/barcode/tags stay empty.

**B. (Optional, Phase 6) socket emit `store:inventory_update`** to a `store_<vendorId>` room when a product's stock/price/active flag changes. Without it we poll.

**C. (Only if you want vendor discovery) `GET /api/customer/stores/nearby`** wrapping the existing `findNearbyStores` for the default address. Note: even with it, the backend would still only let the customer order from the assigned store, so the UI would be informational. I recommend **not** building it; instead the portal shows "Your store" (from the address) and lets the customer change address.

## 9. Environment facts

- `d:\…\Fauran_Customer_Web_Protal\` is empty and is where the app goes.
- No git repo. Node ≥18 required by backend. `.env` exists in backend (not read; contains secrets).
- No Playwright/Vitest installed anywhere yet.

---

## Questions I need answered (I will not guess)

1. **Vendor model:** accept "one store per delivery address" (portal shows *your store*, change by changing address) instead of a multi-vendor browse? (Recommended; no backend change.)
2. **Approve endpoint A** (`/customer/store/catalog`) or use the existing endpoints with client-side grouping and no brand/barcode/tags?
3. **COD limit:** use the admin `maxOrderAmount` (default Rs 4,000) as read from the cart, or do you want a backend rule for Rs 5,000 COD?
4. **Live data (Phase 6):** polling now, optional socket emit later (B)?
5. **Real category names** in your DB (main vs sub-categories) and whether most products have images – can you run the backend with seed data, or share a sample of `GET /customer/categories`? Until then, aisles are built from whatever categories come back, with a fixture map by keyword (e.g. "dairy|egg|bread" → chiller, "frozen" → freezer, "fruit|vegetable" → produce bins, default → gondola).
6. **Stack:** the admin portal is JavaScript. Use **JavaScript** + JSDoc types (matches repo), or **TypeScript** (brief says "if the repo uses it")? Recommended: JavaScript.
7. **Versions:** React 18 + R3F v8 + drei v9 (matches admin portal React 18.3). OK?

---

## Proposed phase plan (each ends with files changed, run commands, what to see; then I stop)

| Phase | Deliverable | Key files |
|---|---|---|
| 1 | Vite + Tailwind app, auth (login/register/verify OTP), address + "your store", category/search grid & list, product card, cart drawer (server cart), checkout (COD / Stripe test card via `@stripe/react-stripe-js`), order confirmation + tracking page (socket timeline + live rider position), PKR formatter, states, a11y | `src/api`, `src/store`, `src/pages`, `src/ui`, `src/utils` |
| 2 | Procedural store engine: `storeConfig.js`, pure `layout.js` (deterministic), fixtures (gondola, chiller, produce bins, counter, signs, doors), pack meshes (box/bottle/pouch), canvas placeholder textures, lighting | `src/scene/*` |
| 3 | First-person controls + collision, click-to-walk, mobile joystick, intro move, hover/tooltips, 3D product card, fly-to-cart, search-to-walk, category teleport, minimap, top bar | `src/scene/controls`, `src/ui/hud` |
| 4 | Shelf View (rails) reusing data + cart | `src/pages/ShelfView` |
| 5 | Streaming by distance, shared geo/materials, dispose, `frameloop="demand"`, DPR cap, PerformanceMonitor, WebGL/low-end fallback, loading screen, error boundary, Vitest unit tests (layout, cart rule, formatting), Playwright smoke | tests |
| 6 | Live data: polling (or socket if B approved), debounce; reuse order tracking | |

Waiting for your answers/approval before creating any code.
