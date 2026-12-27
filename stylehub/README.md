# STYLEHUB – Fashion & Clothing Store

A complete, full-stack, luxury-minimalist clothing e-commerce platform built with the **MERN stack** (MongoDB, Express.js, React.js, Node.js) and **Tailwind CSS**.

---

## Features Implemented

- **Editorial Storefront**: White, black, and warm beige aesthetic with Playfair Display + Inter typography, sticky navigation bar with category mega-dropdowns, responsive mobile drawer, hero banner, New Arrivals, Trending, Best Sellers, Men/Women/Kids collections, Special Offers, Recently Viewed, Testimonials, and Newsletter subscription.
- **Full Category Hierarchy**:
  - **Men**: T-shirts, Shirts, Jeans, Trousers, Hoodies, Jackets, Traditional Wear
  - **Women**: Tops, Dresses, Kurtis, Sarees, Jeans, Skirts, Western Wear
  - **Kids**: Boys Clothing, Girls Clothing, Kids T-shirts, Kids Dresses, Kids Sets
- **Search, Filter & Sort**: Live search suggestions overlay (by product, category, brand, type), filters (category, price range, size, color, brand, rating), sorting (price low/high, newest, best selling, rating), and pagination.
- **Product Details**: Multi-image gallery, variant selectors (XS–XXL sizes & color swatches), quantity control, interactive Size Guide modal (`in`/`cm`), delivery PIN code availability checker, specifications, Add to Cart / Buy Now / Wishlist, customer reviews (+ write review form), and related products.
- **Cart & Wishlist**: Persisted in `localStorage` for guests and automatically synced to MongoDB upon login. Supports quantity updates, size/color editing, coupon code application, free delivery progress bar, and one-click move from wishlist to bag.
- **Authentication & Profile**: JWT-based auth with bcryptjs password hashing, mobile-number/password sign-in (email sign-in remains available), registration, logout, forgot/reset password flow, profile and address editing, and password changes.
- **Checkout & Test Payments**: Full shipping form with validation, COD, UPI, Card, and **Razorpay test mode integration** (safely operates in simulated test mode if keys aren't configured yet). Never stores card numbers, CVVs, or sensitive credentials.
- **Order Management**: Unique order ID (`SH-YYYYMMDD-XXXXXX`), confirmation screen, order history, visual tracking timeline (`Order Placed → Confirmed → Packed → Shipped → Out for Delivery → Delivered`), customer cancel order, and return requests.
- **Admin Dashboard** (RBAC protected): KPI metrics & monthly revenue chart, low stock alerts, full product CRUD with image upload (Cloudinary or local fallback), order status & return management, customer order history drawer, coupon management, and bulk category discount tool.
- **Info & Policy Pages**: About Us, Contact Us, FAQ accordion, Privacy Policy, Terms & Conditions, Return & Refund Policy.
- **Contact & Newsletter Admin**: Contact form submissions and newsletter signups are persisted in MongoDB. Admins can review messages, update their status, and view subscribers.

---

## Project Structure

```text
stylehub/
├── package.json              # Root scripts (install:all, dev, seed, build)
├── .env.example
├── DATABASE_SETUP.md         # MongoDB local & Atlas setup + schema guide
├── server/
│   ├── .env.example          # Backend environment template
│   ├── server.js             # Express entry point
│   ├── seed.js               # Idempotent database seeder
│   ├── config/               # db.js, cloudinary.js, razorpay.js
│   ├── models/               # 9 Mongoose models
│   ├── middleware/           # auth, errorHandler, upload, validate
│   ├── controllers/          # Business logic
│   ├── routes/               # REST API routes
│   ├── data/                 # Categories, 26 products, coupons
│   └── utils/                # JWT & order ID helpers
└── client/
    ├── .env.example          # Frontend environment template
    ├── vite.config.js        # Proxy /api & /uploads to :5000
    ├── tailwind.config.js    # White / black / beige design tokens
    └── src/
        ├── api/              # Axios client with JWT interceptor
        ├── context/          # Auth, Cart, Wishlist, Toast, RecentlyViewed
        ├── components/       # Layout, Home, Product, Common
        └── pages/            # Storefront, Auth, Orders, Info, Admin
```

---

## Prerequisites

1. **Node.js 18+ LTS** (includes `npm`) — https://nodejs.org
2. **MongoDB** (local MongoDB Community Server OR free MongoDB Atlas cloud cluster) — see [DATABASE_SETUP.md](./DATABASE_SETUP.md).

---

## Installation & Setup

### 1. Install all dependencies

From `stylehub/`:

```bash
npm run install:all
```

*(Or manually run `npm install` in `stylehub/`, `stylehub/server/`, and `stylehub/client/`.)*

### 2. Configure Environment Variables

Copy the example env files:

```bash
# Windows PowerShell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Edit `server/.env`:
- Set `MONGO_URI` (local `mongodb://127.0.0.1:27017/stylehub` or your MongoDB Atlas SRV string).
- Change `JWT_SECRET` to a strong random string.
- For a separately hosted frontend, set `CLIENT_URL` to its deployed origin and set `VITE_API_URL` in `client/.env` to the API URL. The default `/api` works for the same-origin deployment described below.
- *(Optional)* Add `CLOUDINARY_*` keys to store uploaded product images in Cloudinary; otherwise uploads fall back cleanly to `server/uploads/`.
- *(Optional)* Add Razorpay **test** keys (`RAZORPAY_KEY_ID=rzp_test_...`, `RAZORPAY_KEY_SECRET=...`) for live Razorpay sandbox modal checkout; otherwise checkout uses a safe simulated test verification flow.

### 3. Seed the Database

Make sure MongoDB is running, then run:

```bash
npm run seed
```

This creates:
- **Admin account**: `admin@stylehub.com` / `Admin@12345`
- **Demo customer**: `customer@stylehub.com` / `Customer@123`
- **19 categories** (Men: 7, Women: 7, Kids: 5)
- **26 curated clothing products** with realistic INR pricing, images, sizes, colors & specs
- **4 active promo coupons**: `STYLE10`, `FIRST20`, `ATELIER500`, `SEASON15`
- **Sample customer reviews** and **2 sample orders**

### 4. Run the App

Start both backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) concurrently:

```bash
npm run dev
```

Or run them in separate terminals:

```bash
# Terminal 1 (API)
npm run dev:server

# Terminal 2 (Frontend)
npm run dev:client
```

Open **http://localhost:5173** in your browser.

### Production website

Configure the production database and secrets in `server/.env`, then build and
start the app from the `stylehub/` folder:

```bash
npm run build
npm start
```

The server serves the built storefront and its API from the same origin at
`http://localhost:5000` (or the configured `PORT`). Product browsing uses the
public `/api/products` endpoint; run `npm run seed` once against the configured
MongoDB database to load the included catalog. If the storefront build is not
present, the server continues to run as an API only.

---

## Security Notes

- Passwords hashed with `bcryptjs` (salt rounds: 12).
- Protected API routes verified with JWT (`Authorization: Bearer <token>`).
- Admin routes enforce role-based authorization (`role === 'admin'`).
- Contact messages and newsletter subscriber emails are stored in the `contactmessages` and `newslettersubscriptions` collections. Admin access is available at `/admin/contacts`; API access uses the protected `/api/admin/contact-messages` and `/api/admin/newsletter-subscribers` routes.
- Security middleware enabled: `helmet`, `cors`, `express-rate-limit`, `express-validator`, centralized error handling.
- `Payments` collection **never stores** card numbers, CVVs, PINs, or banking passwords.
- Never commit `.env` files containing real credentials.

---

## Build for Production

```bash
npm run build
npm start
```

The production frontend bundle is created in `client/dist/` and served by the
server when that folder is present. Deploy the `stylehub/` project with the
built client and configured `server/.env` to publish the storefront.
