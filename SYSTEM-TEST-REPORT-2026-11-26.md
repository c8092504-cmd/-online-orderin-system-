# SIP TEA — Full System Test Report

**Date:** 26 November 2026  
**Project:** `C:\Users\User\Downloads\sip cafe tea`  
**Live development site:** `http://localhost:5173/`  
**Live API:** `http://localhost:5000/api`

## Summary

The existing SIP TEA customer site and API were opened and tested. The frontend production build passes. MongoDB is connected, the live menu returns 30 drinks, and all 30 product image URLs load. Browser checks covered customer pages, ordering interactions that do not create orders, dark/light mode, and desktop/tablet/mobile layouts. Mutating API tests were run only against a temporary isolated MongoDB database and that database was dropped afterward.

No production product, offer, settings, or order data was changed during testing. No real order was placed and no WhatsApp message was sent.

## Passed

### Browser and customer site

- Opened the actual running website in the Codex in-app browser at `localhost:5173`.
- Verified the homepage copy and both hero buttons remain visible above the rotating image layers.
- Observed all five hero slides in sequence, including the loop back to the first slide; each change occurred after about five seconds. The computed fade duration is one second.
- Checked the homepage at desktop (1440 px), tablet (768 px), and mobile (390 px) widths. No horizontal overflow was observed; mobile hero buttons remained visible.
- Fresh browser tab had no console errors or warnings after the hero `fetchPriority` warning was fixed.
- Menu displayed 30 products. Search for “Mango” returned three matching drinks; the Milk Tea filter returned 11.
- Opened Product Details, confirmed the selected product image loaded, and added the item to the cart drawer.
- Tested cart quantity increase/decrease, full cart, removal, and cart persistence after page refresh. Removed the test cart item afterward.
- Checked Offers, About, Contact, Cart, and Checkout pages on desktop and mobile. No broken images or horizontal overflow were observed. The live Offers page correctly showed its empty state because there are no active offers.
- Tested the checkout’s pickup selection: delivery address became hidden and the fee remained $0. Empty required customer details blocked order submission.
- Tested dark mode on Menu, Product Details, Cart drawer, and Checkout; text remained readable and no horizontal overflow appeared. Restored the browser to light mode.

### Live backend and MongoDB (read-only checks)

- MongoDB health endpoint returned connected and seeded.
- Public APIs returned 30 products, 5 categories, 0 active offers, and business settings.
- The 30 products have 30 distinct images, descriptions, and configured positive price values; every image URL returned successfully. All 30 are currently marked available in the live database. This report does not claim those prices are independently verified as official.
- Main database was not changed by the test suite.

### Isolated database API tests

**31 checks passed; 0 failed.** The temporary database was named `sip_tea_codex_audit_test_20261126` and was verified absent after cleanup. Its temporary backend was stopped. A temporary uploaded test image was also removed.

- Admin login, authenticated profile, dashboard overview, and Admin list APIs.
- Category create/delete.
- Product create/edit/delete, price and stock save, and live public menu update.
- Offer create, public visibility, edit/deactivate, and delete.
- Settings save and delivery fee validation.
- Image upload validation and image serving.
- Order validation for invalid size, missing requested-size price, unavailable products, and insufficient stock.
- Server-calculated price, active discount, delivery fee, order totals, stock decrement, and pickup’s zero delivery fee.
- Order persistence and Admin retrieval, including product image snapshot after deleting its product.
- Product Socket.IO change event.
- Orders remained available after restarting the isolated backend.
- Unauthenticated requests to Admin endpoints were rejected.

### Build and project checks

- `npm run build --prefix client` — passed after the console warning fix.
- Frontend and backend dependency trees — resolved with no missing top-level dependencies.
- Backend JavaScript syntax checks — passed for server startup, API routes, and models.
- No frontend test or lint script is configured in the project packages.

## Fixed

- Removed the unsupported React 18 `fetchPriority` prop from the hero image to eliminate the console warning. Existing local image preloading remains active. Confirmed a fresh browser tab has no console warnings/errors afterward.

## Failed

- No application test remained failed after the fix.

## Not tested / limitations

- Did not sign in to the Admin UI in the browser. The Admin login page itself loaded, and Admin authentication and routes passed against the isolated database API, but authenticated dashboard screens and Admin forms were not visually exercised in the browser.
- Admin UI at mobile size and Admin dark mode were not tested.
- Did not submit a valid customer order through the production website. This avoids writing a test order into the live database. Order create/save/retrieval and confirmation payload data were tested through the isolated database API, but the browser Thank You screen was not reached.
- No real WhatsApp handoff was opened or sent. The live Offers page has no active offers, so its populated promotion UI was tested only through the isolated API, not the live page.
- Contact form was inspected but not submitted; it prepares an external WhatsApp message.
- Browser console was checked on the homepage in a fresh tab after the fix. The existing browser tab retained historical warning entries from before the fix.
- No real server restart was performed for the primary application. Static hero assets are stored under `client/public/images/hero-slides/`, and all five were served successfully by the running site.

## Files changed for this test task

- `client/src/App.tsx`
- `client/src/customer.css`
- `client/public/images/hero-slides/sip-tea-hero-1.jpg` through `sip-tea-hero-5.jpg`
- This report

## ZIP contents and exclusions

The delivery ZIP contains the complete existing project source, documentation, static assets, and retained uploads. It excludes `node_modules`, generated `client/dist`, `.env` files, ZIP archives, logs, and temporary test data. It includes `.env.example`.
