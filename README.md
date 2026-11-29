# SIP TEA — Online Ordering System

Full-stack SIP TEA customer ordering website and admin dashboard. Customer checkout saves orders directly through the backend; WhatsApp remains available for contact and Admin customer follow-up.

## Requirements
- Node.js 20+
- MongoDB local or Atlas connection string

## Setup
1. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`, a unique `JWT_SECRET` (at least 32 characters), `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `WHATSAPP_NUMBER`. The server refuses to start with the example JWT secret.
2. From the project root run `npm install` then `npm run install:all`.
3. Run `npm run dev`.
4. Customer site: http://localhost:5173
5. Admin: http://localhost:5173/admin/login
6. API health: http://localhost:5000/api/health

The first server start creates the initial admin from environment variables and seeds SIP TEA categories and starter menu records if the database is empty. Freshly seeded products remain unavailable with zero prices until an Admin configures them. The current local catalog has 30 active products with editable starter price values; those values have not been confirmed as official prices and should be reviewed in Admin before sales. Unset stock means unlimited stock in this system.

## Important launch notes
- Set the business phone and WhatsApp contact values in `server/.env` or Admin settings if the contact and Admin follow-up features will be used.
- The supplied original SIP TEA logo and local drink photographs are included in `client/public/assets`. You can replace or add product, offer and storefront photos from Admin → Menu Products, Offers and Settings.
- Delivery checkout asks the customer to choose Delivery or Pickup. Delivery requires a Moto or Dhaweeye service and a manual delivery address. No GPS permission is requested. Delivery fees are configured globally in Admin → Delivery and recalculated by the server.
- Customer checkout submits directly to the backend and saves to MongoDB; it does not hand off the order through WhatsApp.
- Prices, availability, active offers/discounts, tracked stock and delivery fees are recalculated by the API. Pickup has a zero delivery fee.

## Main features
- Customer home, menu, product configuration, cart, checkout, offers, about and contact.
- Guest checkout; no customer account is required.
- Direct backend checkout and an on-site order confirmation page.
- Admin login, overview, saved order monitoring, products, categories, offers, delivery, business settings and profile/account.
- Socket.IO events for live menu/order/settings updates.
- Local image uploads under `uploads/` (created automatically) with JPG/PNG/WEBP MIME and 5MB size checks; SVG uploads are rejected to avoid active-content risks.
- Persistent cart and theme preference.

This is an implementation foundation. Run the setup and verify the real MongoDB connection, credentials, business phone, product images and local delivery fees before production deployment.


## Admin login and password recovery

- The admin login is available at `/admin/login`.
- New installations must set a unique `ADMIN_PASSWORD` (at least 12 characters) in `server/.env`; the application no longer silently creates the well-known demo password.
- To reset an existing local admin account safely, follow `ADMIN-PASSWORD-RESET.md` and run `npm run admin:reset` from the project root. The reset is a local CLI task; no public password-reset endpoint is exposed.

## Customer website update (November 2026)
- Home uses `/images/home-hero.png` with the SIP TEA daily drink message, menu/order buttons, benefits, four popular database drinks, About preview and contact/location information.
- Menu uses the coffee-brown/gold design, a three-drink banner, search and the requested category filters. Product cards show real database values and open Product Details; Add to Cart is inside the modal.
- Customer product cards do not show favorite icons or direct Add to Cart buttons. Cart and checkout remain connected to the backend.
- The customer checkout saves the order directly and shows the on-site confirmation; it does not open WhatsApp.
- About Us has its own page with the business story, mission, quality commitment, location, opening hours and contact numbers.
- The menu and offers are read from the existing MongoDB API. Menu messages distinguish a server connection issue, a search/category with no matching drinks, and an empty published menu.
- Admin → Business Settings includes a storefront photo upload. The bundled café fallback is cropped from the supplied reference; replace it with the original high-resolution café photo when available.
- The customer navigation collapses to a dark, readable mobile dropdown. The site uses charcoal, cream and the brand’s caramel-gold accent.
- The Vite server is bound to 0.0.0.0 and uses strict port 5173, so startup fails clearly if that port is already occupied instead of silently opening the wrong address.

## Reference design update
The customer and admin pages use the existing backend and SIP TEA assets. Active products, including sold-out products, remain visible; the customer UI disables ordering when a product is unavailable, has no positive price, or has no tracked stock remaining. Offers are limited to active offers within their date range. Checkout recalculates price, offer and delivery fees on the server, and pickup is always free.

## Delivery configuration
Admin → Delivery controls delivery availability, Moto and Dhaweeye availability, Pickup availability, and one global `deliveryFee`. Pickup orders are always charged $0 delivery. Delivery checkout requires a manual address; no delivery-area selector or GPS permission is used.

## Stock quantity controls
- In Admin → Menu Products → Add/Edit Drink, set Stock quantity to a whole number to enable stock tracking.
- Leave the field empty for unlimited stock.
- The order API checks stock on the server and reserves quantities atomically before saving an order. If stock is insufficient, the order is rejected.
- Products with zero tracked stock remain visible as unavailable. The Admin can replenish stock by editing the product.

## Quick start on Windows
1. Install Node.js 20+ and start a local MongoDB service (or configure MongoDB Atlas).
2. Double-click `START-SIP-TEA.bat` once. It creates `server/.env` from the example and stops so you can configure it.
3. Edit `server/.env`: set a strong unique `JWT_SECRET`, an `ADMIN_PASSWORD` with at least 12 characters, your `MONGODB_URI`, and the verified SIP TEA WhatsApp number in international digits.
4. Double-click `START-SIP-TEA.bat` again. It installs missing dependencies, starts the API and Vite development server, and opens the customer website in your default browser.
5. Admin login: `http://localhost:5173/admin/login`.

## Current local catalog (26 November 2026)

The configured local database contains 30 active products with 30 distinct local images, descriptions, categories and positive prices for Small, Medium and Large. The current price values are editable starter suggestions, not confirmed official prices. Stock is unset for each record and therefore treated as unlimited. The downloadable source package excludes the local MongoDB records; a fresh database will seed the 30 products as unavailable drafts with zero prices until Admin configures them.

## Order Details and Theme Notes

- Admin order details use saved item image snapshots, with the current product image used as a fallback for older orders.
- Order cards show per-item image previews; mobile order details stack customer and item information.
- Dark mode is the default and the light/dark preference persists in the browser.
- Audit results and limitations: `FINAL-AUDIT-REPORT.md`.
