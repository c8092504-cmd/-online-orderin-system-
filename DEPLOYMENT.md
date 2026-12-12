# SIP TEA free-tier deployment

The application uses a Vite customer/admin frontend, an Express + Socket.IO API, MongoDB, and ImageKit for admin-uploaded images. The free-tier preparation uses MongoDB Atlas M0, a Render Free web service, and ImageKit for persistent image storage and delivery.

## Important free-tier limits

- Render Free services sleep after 15 minutes without traffic, can take about a minute to wake, and have an ephemeral filesystem. Render describes Free services as suitable for testing and hobby use, not production. New admin uploads are stored in ImageKit, so they persist across backend restarts and redeployments. Local development can still use `server/uploads` when ImageKit is not configured.
- Atlas M0 has a 512 MB storage limit. The existing cluster dashboard showed about 142 MB in use at the last inspection. Keep an eye on Atlas storage and connection limits.
- Vercel Hobby is limited to personal, noncommercial use. SIP TEA is a customer ordering business, so do not use Hobby as its commercial production host. Use a free static host whose terms allow commercial websites, or obtain a permitted Vercel plan. Cloudflare Pages can host the static Vite frontend, subject to its current free limits.
- ImageKit's published Forever Free plan currently includes 20 GB monthly bandwidth and 3 GB media-library storage. Bandwidth resets monthly; uploads stop when storage is full, and delivery stops if monthly bandwidth is exceeded. Recheck the current plan page before signing up because limits can change.

## GitHub

Repository: `https://github.com/c8092504-cmd/-online-orderin-system-`

Keep `server/.env` and `client/.env` out of Git. `.gitignore` excludes `.env` files; `server/.env.example` contains placeholders only. Never commit actual credentials.

## ImageKit image storage

Create an ImageKit account at [imagekit.io/registration](https://imagekit.io/registration/) and obtain the public key, private key, and URL endpoint from the ImageKit dashboard. The backend uses the official `@imagekit/nodejs` SDK: authenticated admins upload images to the `/sip-tea` folder through `/api/admin/upload`; MongoDB stores the delivered image URL and ImageKit file ID for products, categories, offers, profile images and business settings. Order items keep image URL and file ID snapshots so old orders retain their image reference if a product changes later.

Set these variables in the backend environment (local `server/.env` or Render's private environment settings):

- `IMAGEKIT_PUBLIC_KEY`
- `IMAGEKIT_PRIVATE_KEY`
- `IMAGEKIT_URL_ENDPOINT`

Keep all three values on the backend. In particular, never put `IMAGEKIT_PRIVATE_KEY` in a `VITE_` variable or frontend code, and never commit real values. `server/.env.example` contains blank placeholders only. In production, the upload endpoint returns a configuration error until all three values are present. Locally, if ImageKit is not configured, uploads continue to use the ignored `server/uploads` folder for development only.

The app does not migrate existing MongoDB image URLs or delete existing external media assets as part of this change. Existing records continue using their stored URLs. The current checkout has no locally uploaded files to migrate; files stored on a previous hosting service or external account must remain available until you deliberately migrate them.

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
- `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT` — enter the values from your ImageKit dashboard in Render's private environment settings.

These ImageKit values are intentionally not required by the Render Blueprint, so an account setup delay does not block the API deployment. Add them later in Render's private environment settings; until then, production image uploads return a clear configuration error while existing stored image URLs continue to be served. Render supplies `PORT`. Do not set `UPLOAD_DIR` for Render Free. The ephemeral local upload directory is only a local-development fallback.

The existing Atlas project currently has a database user with broad `atlasAdmin` access. For an internet-facing application, use a separate least-privilege database user with `readWrite` on `sip_tea`; do not change or delete the existing user. Atlas Network Access must allow the Render service's outbound IP ranges. Obtain those ranges from the service's **Connect → Outbound** view and add only the required ranges; never use `0.0.0.0/0`.

## Frontend

For Vercel's existing project, the app root is `client`, build command is `npm run build`, and output directory is `dist`. The project needs these **build-time** variables once the backend URL exists:

- `VITE_API_URL=https://<render-service-host>/api`
- `VITE_SOCKET_URL=https://<render-service-host>`

Do not set either variable to `localhost` in a hosted frontend. Because Vercel Hobby excludes commercial use, this Vercel configuration is suitable only for a noncommercial demo. For commercial use with a $0 hosting target, deploy the same static Vite build to an eligible free static host instead and use the same two public API URL values.

## Image migration

Images in `client/public` are deployed with the frontend. MongoDB records may also point to legacy `/uploads/...` files or existing cloud URLs. Do not remove old hosting assets or rewrite database URLs until the corresponding images are confirmed available at their replacement location. The current local `server/uploads` folder contains no uploaded files (only its empty directory marker), so this checkout has no local upload files to migrate.

## Verification

After Render environment variables and Atlas access are configured, `/api/health` must return HTTP 200 with `ok: true`, `database: "connected"`, and `seeded: true`. Then set the frontend API/socket URLs and redeploy. Verify public products/categories/offers/settings, admin login, uploads, Socket.IO, and order processing against the live services. Do not test by submitting a real customer order.
