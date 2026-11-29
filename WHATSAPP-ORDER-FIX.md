# SIP TEA — WhatsApp order delivery fix

## Why WhatsApp was not opening

The checkout waited for the API request to finish and only then called `window.open()`. Browsers commonly block a new tab opened after an asynchronous wait. The checkout now opens a blank tab immediately from the customer's submit click, saves the order through the API, and redirects that tab to WhatsApp after the API confirms the order. If the browser blocks the tab, the success screen shows a manual **Open WhatsApp & Send Order** link.

## Where orders go

1. Customer presses **Place Order & Open WhatsApp**.
2. The server validates live product availability and saves the order in MongoDB.
3. The order appears in **Admin → Orders** and **Admin → Overview → Recent Orders**.
4. WhatsApp opens with the order details prefilled to the SIP TEA business number.
5. The customer must press **Send** in WhatsApp. The website cannot send a WhatsApp message silently; that requires a separately configured WhatsApp Business Platform API integration.

## Set the destination number

Open **Admin Login → Settings → Business information** and enter the SIP TEA WhatsApp number with country code, digits only (for Somaliland use the `252` country code). Save the profile.

If the WhatsApp number field is blank, checkout falls back to the primary business phone, then the secondary phone. A local 9-digit Somaliland number is normalized by adding `252`.

For a production install, also set `WHATSAPP_NUMBER=252...` in `server/.env` as the initial default. Do not leave the example placeholder `252XXXXXXXXX` in use.

## Admin UI

The admin workspace has a refreshed dark chocolate sidebar, cream content area, updated cards, responsive mobile navigation, and a redesigned login surface. Orders refresh in real time through Socket.IO when the API emits `order:created`.

## Start locally

1. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`, a strong `JWT_SECRET`, `ADMIN_PASSWORD`, and `WHATSAPP_NUMBER`.
2. Install dependencies: `npm run install:all` from the project root.
3. Start both apps: `npm run dev`.
4. Open `http://localhost:5173`.

If the admin account already exists in MongoDB, use the included secure admin reset instructions rather than assuming the sample credentials will replace the existing account.
