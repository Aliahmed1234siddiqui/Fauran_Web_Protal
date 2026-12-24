# Fauran Mart - Customer Web Portal

React + Vite (JavaScript) customer portal for the existing Fauran backend.
Docs: [docs/customer-web-discovery.md](docs/customer-web-discovery.md)

## Run

1. Start the backend (`Furan_Backend_Source/furan-backend`): `npm run dev` (port 5000).
   Set `CLIENT_URL=http://localhost:5174` in the backend `.env` so CORS and the refresh cookie work.
2. In this folder:
   ```
   cp .env.example .env     # then set VITE_STRIPE_PUBLISHABLE_KEY (pk_test_...) for card payment
   npm install
   npm run dev              # http://localhost:5174
   ```
3. `npm run lint`, `npm test`, `npm run build`.

## How it works

- One store per delivery address (backend rule): the default address decides the store you shop from.
- Catalog comes from the new read-only `GET /api/customer/store/catalog`; it refreshes every 60 s.
- Cart, prices, stock and order totals are always the server's. The client never sends prices.
- Chat: customers chat with the rider of an order and with Fauran Support (`/messages`). Chats poll (open chat 5 s, badges 30 s); with a long-running backend, Socket.IO also delivers them at once.
- The access token is kept in `sessionStorage`. A new tab asks for a new one with the refresh cookie.
- Env: `VITE_API_URL`, `VITE_SOCKET_URL`, `VITE_STRIPE_PUBLISHABLE_KEY`.

## Before going live (backend)

- CORS allows one browser origin (`CLIENT_URL`). This portal and the admin portal cannot both be allowed until the backend accepts a list.
- The refresh cookie is `SameSite=Strict`. If the portal and API are on different sites, customers sign in again in each new tab and when the access token expires.

## Two ways to shop

- **Store View**: the walk-in 3D store (needs WebGL).
- **Website View**: a regular shopping site (hero banners, category tiles, product rows, category pages with a sidebar, search results, inline ADD buttons and a floating cart bar).

The choice is remembered. Devices without WebGL, or weak devices, start in Website View, and so does any device where the 3D scene fails to load. Deep link: `/?cat=<categoryId>` or `/?cat=deals` opens a category in Website View.

## Theme

Same teal + peach design as the Fauran admin portal, with a light and a dark theme (toggle in the top bar and on the sign-in pages, remembered in `localStorage` as `fauran_theme`). Colours are CSS variables in `src/index.css`; Tailwind reads them from `tailwind.config.js`.

## Development preview (no backend needed)

`npm run dev`, then open `/?dev=1` for the logged-in pages with sample data. Extra switches: `&view=3d|shelf|list`, `&theme=dark`, `&cart=1`, `&product=prod5`. `/dev/store` shows only the 3D store. These exist only in development builds.

## Store posters

Drop any image (jpg, png or webp, any size) into `src/assets/posters/`. It is hung in the 3D store automatically:
on the walls and from the ceiling by the door. Pictures are shrunk to 1024 px and only loaded while a customer is near them.
