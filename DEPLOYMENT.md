# SIP TEA production deployment

The customer/admin frontend is a Vite single-page app. The API is a long-running Express server with Socket.IO and locally served uploaded images. Deploy the frontend and API as separate services: Vercel for `client/`, and a persistent Node web service (the included `render.yaml` targets Render) for `server/`. This backend is not a Vercel Function: `server/src/index.js` calls `server.listen()` and runs Socket.IO, so deploying `server/` as a Vercel serverless function would not correctly host the existing application.

## Vercel frontend

In the Vercel project that serves `online-orderin-system11.vercel.app`:

1. Set **Root Directory** to `client`.
2. Select **Vite** (or keep framework auto-detection), build command `npm run build`, and output directory `dist`.
3. Add these Production environment variables, using the real URL of the deployed backend (do not include a trailing slash):
   - `VITE_API_URL` = `https://<your-api-host>/api`
   - `VITE_SOCKET_URL` = `https://<your-api-host>`
4. Redeploy after adding/changing build-time variables. `client/vercel.json` rewrites client-side routes such as `/contact` to `index.html`.

Do not set these variables to `localhost` in Vercel. The local `client/.env.example` is for development only.

## Backend service

Create a Render Web Service from this repository using the included `render.yaml` Blueprint, or configure a service manually with **Root Directory** `server`, build command `npm ci`, start command `npm start`, and health check path `/api/health`. The included Blueprint attaches a persistent disk at `/var/data` for uploaded images; Render persistent disks require a paid service plan and incur charges when deployed. If you do not want that storage cost, choose a persistent external object-storage design before deploying; ephemeral local disk can lose uploaded files during redeploys/restarts.

Configure these variables in the backend service's private environment settings. Do not commit them or put their values in chat:

- `MONGO_URI` — the existing MongoDB Atlas connection string and database name.
- `JWT_SECRET` — preserve the existing value if this is the same production system; otherwise supply a unique cryptographically random value of at least 32 characters.
- `JWT_EXPIRES_IN` — optional; defaults to `7d` when omitted.
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD` — needed to seed the first admin only; keep the existing database/admin intact.
- `ADMIN_NAME`
- `ADMIN_EMAIL`
- `WHATSAPP_NUMBER`
- `CLIENT_ORIGIN` — exact frontend origin, currently `https://online-orderin-system11.vercel.app` (no path or trailing slash).
- `UPLOAD_DIR` — `/var/data/uploads` when using the included disk.
- `NODE_ENV` — `production`.

`PORT` is assigned by the hosting service. The service health check reports ready only after MongoDB is connected and the idempotent initialization has finished. Verify MongoDB Atlas Network Access allows connections from the backend host's outbound addresses. Do not delete/reset the database.

`ADMIN_RESET_USERNAME` and `ADMIN_RESET_PASSWORD` are only read by the separate manual `admin:reset` utility. Do not set them for normal service startup and do not run that utility as part of deployment.

## Deploy and verify

1. Push the reviewed code to the repository branch used by both hosting services.
2. Create/configure the backend first and wait for `https://<your-api-host>/api/health` to return HTTP 200 with `ok: true`, `database: "connected"`, and `seeded: true`.
3. Set the two Vercel variables to that exact backend host and redeploy the frontend.
4. Verify the Vercel `/contact` page loads, then check `/api/health` on the backend and exercise public products/settings, admin sign-in, uploads, and a non-production test order before routing real customers.

No production order, profile, or catalog data should be used for destructive QA.
