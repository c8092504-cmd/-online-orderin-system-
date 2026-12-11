# SIP TEA free-tier deployment

The application uses a Vite customer/admin frontend, an Express + Socket.IO API, MongoDB, and local image-upload routes. The current free-tier preparation uses MongoDB Atlas M0, a Render Free web service, and Cloudinary for newly uploaded images.

## Important free-tier limits

- Render Free services sleep after 15 minutes without traffic, can take about a minute to wake, and have an ephemeral filesystem. Render describes Free services as suitable for testing and hobby use, not production. Cloudinary is used so new image uploads survive restarts; old local `/uploads/...` files must be migrated before deploying if any exist outside this checkout.
- Atlas M0 has a 512 MB storage limit. The existing cluster dashboard showed about 142 MB in use at the last inspection. Keep an eye on Atlas storage and connection limits.
- Vercel Hobby is limited to personal, noncommercial use. SIP TEA is a customer ordering business, so do not use Hobby as its commercial production host. Use a free static host whose terms allow commercial websites, or obtain a permitted Vercel plan. Cloudflare Pages can host the static Vite frontend, subject to its current free limits.
- Cloudinary Free has monthly credit limits for storage, transformations, and image bandwidth. Check usage in the Cloudinary dashboard and do not assume unlimited delivery.

## GitHub

Repository: `https://github.com/c8092504-cmd/-online-orderin-system-`

Keep `server/.env` and `client/.env` out of Git. `.gitignore` excludes `.env` files; `server/.env.example` contains placeholders only. Never commit actual credentials.

## Render backend

The root `render.yaml` configures a Render Free Web Service with:

- Root directory: `server`
- Build command: `npm ci`
- Start command: `npm start`
- Health check: `/api/health`
- No persistent disk

Set these in Render's private environment settings:

- `NODE_ENV=production`
- `MONGO_URI` — the Atlas URI for the existing Cluster0 and the `sip_tea` database.
- `JWT_SECRET` — keep the established production value if one already exists; otherwise generate a long random secret locally.
- `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_NAME`, `ADMIN_EMAIL` — use the existing admin values; do not reset the account.
- `WHATSAPP_NUMBER` — the existing business number.
- `CLIENT_ORIGIN` — the exact public frontend origin, without a path or trailing slash.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — obtain these from the Cloudinary console. Keep the API secret only on the backend.
- `CLOUDINARY_FOLDER=sip-tea` (optional; this is the default).

Render supplies `PORT`. Do not set `UPLOAD_DIR` for Render Free. New admin image uploads are sent to Cloudinary when credentials are configured. Local development continues to write uploads to `server/uploads` when Cloudinary is not configured.

The existing Atlas project currently has a database user with broad `atlasAdmin` access. For an internet-facing application, use a separate least-privilege database user with `readWrite` on `sip_tea`; do not change or delete the existing user. Atlas Network Access must allow the Render service's outbound IP ranges. Obtain those ranges from the service's **Connect → Outbound** view and add only the required ranges; never use `0.0.0.0/0`.

## Frontend

For Vercel's existing project, the app root is `client`, build command is `npm run build`, and output directory is `dist`. The project needs these **build-time** variables once the backend URL exists:

- `VITE_API_URL=https://<render-service-host>/api`
- `VITE_SOCKET_URL=https://<render-service-host>`

Do not set either variable to `localhost` in a hosted frontend. Because Vercel Hobby excludes commercial use, this Vercel configuration is suitable only for a noncommercial demo. For commercial use with a $0 hosting target, deploy the same static Vite build to an eligible free static host instead and use the same two public API URL values.

## Image migration

Images in `client/public` are deployed with the frontend. MongoDB records may also point to uploaded `/uploads/...` files. Before switching to Render Free, upload any surviving original files to Cloudinary and update their database image URLs to the returned secure Cloudinary URLs. The current local `server/uploads` folder contains no uploaded files (only its empty directory marker), so this checkout does not contain local upload files to migrate. Do not delete old Cloudinary assets or change database records until the corresponding images are confirmed available.

## Verification

After Render environment variables and Atlas access are configured, `/api/health` must return HTTP 200 with `ok: true`, `database: "connected"`, and `seeded: true`. Then set the frontend API/socket URLs and redeploy. Verify public products/categories/offers/settings, admin login, uploads, Socket.IO, and order processing against the live services. Do not test by submitting a real customer order.
