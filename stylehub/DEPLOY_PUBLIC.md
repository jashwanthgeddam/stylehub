# Publishing STYLEHUB as a Public Website

`stylehub/` is configured as a single-origin production web app: the Express server serves both the built React storefront (`client/dist`) and the REST API (`/api/*`) from one public HTTPS URL.

---

## Option 1 — Deploy Permanently to Render (Free Tier Available)

1. Push the `stylehub/` folder to a GitHub repository.
2. Go to [render.com](https://render.com) → **New** → **Blueprint** (or **Web Service**).
3. Select your repository (if the repo contains the parent `style hub` folder, set **Root Directory** to `stylehub`).
4. Render automatically detects `render.yaml` (`buildCommand: npm run install:all && npm run build`, `startCommand: npm start`).
5. Click **Deploy**. Your site will be live at `https://<your-app>.onrender.com` and the Website Hub at `https://<your-app>.onrender.com/hub`.

---

## Option 2 — Deploy Permanently to Railway

1. Push `stylehub/` to GitHub (or install the Railway plugin / CLI).
2. Create a new project on [railway.app](https://railway.app) pointing to `stylehub/`.
3. Railway uses `railway.json` to build and start the server.
4. Set environment variables (minimum):
   - `NODE_ENV=production`
   - `ALLOW_LAN_CORS=false`
   - `USE_LOCAL_DB=auto`
   - `JWT_SECRET=<long-random-secret>`
5. Under **Settings → Networking**, click **Generate Domain** to get your public HTTPS URL.

---

## Option 3 — Share Instantly from This PC (Temporary Public Link)

If you just want a quick public URL while your PC is running, install Cloudflare Tunnel (`cloudflared`) and run:

```powershell
cloudflared tunnel --url http://localhost:5000
```

It prints a temporary `https://*.trycloudflare.com` URL anyone on any device can open.

---

## Before Accepting Real Customers

- **Database:** By default (`USE_LOCAL_DB=auto`), the app runs with its built-in JSON catalog (`26` products, `19` categories, `4` coupons). On cloud hosts, local disk storage resets on redeploys — connect a free **MongoDB Atlas** cluster by setting `MONGO_URI` in your host's environment variables, then run `npm run seed` once.
- **Payments:** Add live **Razorpay** keys (`RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`) and set `USE_LOCAL_DB=false` before taking real payments.
- **Secrets:** Replace the default `JWT_SECRET` and change the seeded admin password (`SEED_ADMIN_PASSWORD` or in the database) before public launch.
- **Images:** Uploaded product images use local `/uploads/` unless you add `CLOUDINARY_*` keys.
