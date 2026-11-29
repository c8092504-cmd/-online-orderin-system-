# SIP TEA — Final System Audit

**Audit date:** 26 November 2026  
**Project:** Existing SIP TEA React/Vite, Express and MongoDB system

## Project overview

The existing application was audited without replacing its architecture. The customer frontend, Admin API, MongoDB catalog, order routes, authentication, uploads and Socket.IO were inspected. The checked local database is `sip_tea`; its connection details and credentials are intentionally omitted here.

## Summary

- **FIXED:** The app’s saved local URL was unreachable because the API and frontend processes were stopped. MongoDB was reachable; both existing app servers were started on ports 5000 and 5173.
- **PASSED:** Production build, backend syntax, package resolution, production dependency audit, local database health, configured Admin login, key protected Admin APIs, product/image checks, and isolated API/order tests.
- **NOT TESTED:** Visual browser interaction, browser console, responsive screenshots, theme appearance and customer cart interactions. The computer/browser control could not identify the current Chrome URL, so no browser visual pass is claimed.
- No production order was created. Checkout tests ran in a temporary MongoDB database; that database and the temporary uploaded image were removed.

## Checks and results

| Area | Status | Result |
|---|---|---|
| Frontend production build | **PASSED** | `npm run build` completed successfully. |
| Backend syntax | **PASSED** | `node --check` passed for the server entry, API routes and models. |
| Dependency resolution | **PASSED** | `npm ls --depth=0` resolved the installed client and server packages. |
| Dependency security audit | **PASSED** | `npm audit --omit=dev` reported zero vulnerabilities for server and client dependencies. |
| Existing unit/lint scripts | **NOT TESTED** | No test or lint script is defined in the root, client or server package manifests. |
| Local MongoDB/API | **PASSED** | MongoDB connected; `/api/health` reported connected and seeded. |
| Catalog | **PASSED** | 30 distinct products returned by the API, with 30 unique local image paths. All referenced image files returned successfully through the running frontend. |
| Customer route shell | **PASSED** | `/`, `/menu`, `/offers`, `/about`, `/contact`, `/cart`, `/checkout` and `/admin/login` returned the SPA shell with HTTP 200. This is an HTTP route check, not a browser-render check. |
| Configured Admin login | **PASSED** | Login using the existing local configuration returned 200 without exposing a password hash. Read-only identity, overview, orders, products, categories and offers APIs returned 200. The production order list was empty. |
| Admin authentication | **PASSED** | In the isolated database, missing JWT and incorrect password were rejected; valid login and protected identity succeeded. Password storage was verified as a bcrypt hash. |
| Product management API | **PASSED** | Isolated create, edit and delete; price, image, availability, stock edits; valid image upload; invalid image contents rejected. A zero-stock active product remained visible in the public API. |
| Category management API | **PASSED** | Isolated create, edit and delete succeeded. Deleting a category still referenced by a product was rejected with 409. |
| Offers API | **PASSED** | Isolated create, public listing, deactivate and delete succeeded. A percentage above 100 was rejected. |
| Settings/profile | **PASSED** | Isolated business, logo and delivery setting updates persisted when read back. Profile edit persisted. A password change with an incorrect current password was rejected. |
| Socket.IO | **PASSED** | A live `product:changed` event was observed on an isolated API connection after an Admin product edit. |
| Checkout/orders | **PASSED** | In isolation, pickup and delivery orders were saved with generated numbers and item image snapshots. Pickup fee was $0. A $3.50 item with a 10% offer and $4.25 delivery fee produced the expected $7.40 total. Browser-submitted totals were ignored in favor of server calculations. Admin order history returned the saved snapshots. |
| Order validation | **PASSED** | Isolated checks rejected empty orders, quantity above 20, insufficient tracked stock, unavailable products, a selected size without a price, disabled delivery and a missing delivery address. Negative delivery fees were rejected. |
| Browser visual/interaction checks | **NOT TESTED** | Browser control stopped because it could not verify the active Chrome URL. No screenshot, visual comparison, browser console inspection, desktop/mobile interaction or theme visual check was performed. |
| Cart persistence/UI | **NOT TESTED** | Cart behavior was inspected in source but not exercised in an actual browser session. |
| Duplicate API order retry | **NOT TESTED** | The checkout button is disabled while a request is in progress, but no server-side idempotency key/retry test was performed. |
| Offer date boundaries | **NOT TESTED** | Percentage validation was exercised; date-edge behavior was not run end to end. |

## Audit notes

### Products and pricing

The live local database contains 30 active products. Each has a description, category, local image and positive prices for Small, Medium and Large. The price entries are editable starter suggestions and have not been confirmed as official SIP TEA prices. Stock is unset for each record; the application treats unset stock as unlimited. A fresh database seeds unavailable, zero-priced drafts.

### Checkout and WhatsApp

Customer checkout currently submits directly to the backend and shows the on-site confirmation page. It does not hand off an order through WhatsApp, matching the earlier explicit customer checkout instruction. WhatsApp contact/Admin follow-up features remain separate. Do not report WhatsApp ordering as tested or available.

### Home page scope

The current Home reference explicitly excludes a promotions section and Gallery. Active offers are managed on the separate Offers page; their active public API and isolated discount calculation were checked.

### Test harness corrections

An initial isolated test attempt used a Windows filesystem path as an ESM import URL and stopped before the full workflow. A later consolidated harness recorded three failing assertions: a Socket.IO `.once()` waiter timed out while the same connection’s `onAny` listener observed `product:changed`, and two order amount assertions failed in that harness. A focused follow-up isolated run observed the Socket.IO event via `onAny` and returned the expected pickup total ($6.30) and delivery total ($7.40). The temporary database was dropped after each run. These harness issues are recorded rather than presented as a clean single-suite pass.

### Environment and packaging

`server/.env` contains the required local configuration, but its values were not printed or included in the package. The local MongoDB database is not included in the ZIP. Temporary audit databases and upload files were checked and removed. The package excludes `.env`, `node_modules`, generated build output and runtime uploads.

## Bugs fixed during this audit

- **FIXED:** Started the existing backend and frontend after discovering both were stopped while the browser retained a stale `localhost:5173` URL.
- **FIXED:** Updated `README.md` and `START-HERE.txt` to match the current direct-backend checkout, menu-card behavior, local catalog status and zero-stock visibility. Removed stale claims that checkout opens WhatsApp or that zero-stock products are hidden.
- **FIXED:** Verified that the current source exposes active zero-stock items in the public API while the customer order controls and server stock reservation prevent ordering them.

## Failed checks

- The first test harness run failed during test setup due to Windows ESM URL handling; the harness was corrected.
- The consolidated harness had the three assertion failures described above. Focused follow-up checks confirmed the actual order totals and observed the Socket.IO event. These are retained here as test-run failures; no confirmed backend defect remains from those assertions.
- No browser visual test was completed; see **NOT TESTED** above.

## Final readiness

The local system is running and the backend order, validation and Admin API paths passed isolated tests. The production build and dependency audit passed. The system is **not visually verified or deployment-certified** because browser interaction, responsive/theme checks, order retry behavior and offer date boundaries remain untested. Review and confirm the editable starter prices in Admin before selling drinks.
