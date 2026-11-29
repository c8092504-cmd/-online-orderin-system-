# SIP TEA — Build and Test Report

Date: 2026-11-16

## Changes made in this pass
- Refined the customer homepage hero copy and visual composition to match the supplied SIP TEA reference: warm chocolate/cream/gold palette, drink collage, benefit panel and offer panel.
- Changed the homepage product showcase to display up to six available drinks.
- Added optional stock quantity management to product records and the admin product form. Blank stock means unlimited; zero stock hides the item from the public menu.
- Added server-side stock validation and atomic stock reservation when orders are created. If order creation fails, reserved stock is restored.
- Added stock restoration when an admin cancels an order. Cancelled orders cannot be reopened, avoiding accidental stock double-restoration.
- Tightened order validation for quantities, size, sweetness, ice and selected add-ons.
- Added a Windows `START-SIP-TEA.bat` helper that installs missing dependencies, starts the development servers and opens the customer site in the default browser after local configuration.
- Removed the unused delivery-area field from the order schema.

## Checks actually run
- `node --check server/src/index.js` — passed.
- `node --check server/src/routes/api.js` — passed.
- `node --check server/src/models/index.js` — passed.
- TypeScript `transpileModule` syntax check for `client/src/App.tsx` — passed with zero syntax diagnostics.
- ZIP archive integrity check — run after packaging.

## Checks not completed in this environment
- Frontend production build (`tsc -b && vite build`) — not run because the required npm packages were not installed. npm registry access failed with DNS `EAI_AGAIN`.
- Live MongoDB integration and database migrations — not run; no MongoDB server/connection is available here.
- Browser visual / responsive QA — not run in a real browser session.
- End-to-end customer checkout and real WhatsApp handoff — not run; requires a configured MongoDB instance and verified WhatsApp business number. WhatsApp remains click-to-chat and the customer must press Send.

## Required before production
1. Configure `server/.env` from `.env.example` with a strong unique `JWT_SECRET`, a unique `ADMIN_PASSWORD` of at least 12 characters, `MONGODB_URI`, and the verified WhatsApp number in international digits.
2. Install dependencies with internet access using `npm install`, then `npm run install:all`.
3. Run `npm run build` and resolve any environment-specific build errors.
4. Start MongoDB and the app, then test the customer and admin flows using `README.md`.
5. Enter the approved SIP TEA product prices and verify all menu content and images in Admin → Menu Products before enabling products for ordering.

This report deliberately distinguishes syntax checks from a full production build and live integration testing. The project is not certified as production-ready until the outstanding checks above pass.
