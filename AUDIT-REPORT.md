# SIP TEA — UI and checkout repair report

## Fixed in this source package
- Replaced the generic circular mark with the supplied SIP TEA logo in the customer header, footer, admin header, login page, and logo preview fallback.
- Added local, bundled drink photography for Brown Sugar Boba, Mango Fruit Tea, Strawberry Milk Tea, and Taro Boba. Product cards and admin product cards now use local fallback images when a product image is empty or its saved URL fails to load.
- Fixed image URL construction to use the configured API host rather than always hard-coding localhost:5000.
- Updated the home hero to use real drink photography instead of a bubble-tea emoji.
- Added an always-visible Admin Login link to the customer header, routing to `/admin/login` on desktop and mobile.
- Added checkout delivery choices: Mooto, Dhaweeye, and Pickup. Mooto/Dhaweeye orders keep the delivery address entered manually by the customer; no GPS permission or geolocation is used.
- Added `deliveryMethod` to the MongoDB Order schema and API validation/saving, and included the selected delivery provider in the WhatsApp order message.
- Admin order cards display the selected delivery provider.

## Validation performed
- `node --check` passed for the server entry point, API routes, and Mongoose models.
- Source assertions verified that the customer header contains the Admin Login link, the checkout offers all three delivery methods, and local drink/logo assets exist.
- ZIP archive integrity check passed after packaging.

## Not verified
- React/Vite production build was not run successfully because `npm install` timed out and the dependency cache does not contain all required packages. Run `npm install` in `client/` and then `npm run build` before production deployment.
- A live MongoDB connection, WhatsApp delivery, and browser end-to-end checkout were not tested in this environment. WhatsApp uses click-to-chat: the customer must still press Send.
- The bundled drink images are menu fallback photography. Replace them with SIP TEA's exact real product photos as the client supplies them, using Admin → Menu Products → Edit Drink → Image.

## Delivery vehicle selection update (2026-11-04)
- Checkout now asks the customer to choose Delivery or Pickup first.
- When Delivery is selected, the customer chooses Mooto or Dhaweeye.
- When Dhaweeye is selected, a second selector appears for Car or Moto.
- The selected method is saved in the order and included in the WhatsApp order message.
- Backend validation and the MongoDB order schema accept `Mooto`, `Dhaweeye Car`, and `Dhaweeye Moto`.
- Server JavaScript syntax checks passed. Frontend production build and live MongoDB/WhatsApp behavior still require environment-based testing.


## Checkout revision
- Delivery services are now only **Mooto** and **Dhaweeye**. The extra Dhaweeye Car/Moto vehicle selection has been removed.
- Removed the Apply an offer control from checkout as requested; offer administration and customer-facing offers remain separate.
