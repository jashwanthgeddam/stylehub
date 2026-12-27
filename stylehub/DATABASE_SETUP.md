# Database Setup Guide (MongoDB)

STYLEHUB uses **MongoDB** via **Mongoose ODM** with 9 structured collections.

---

## Option A: MongoDB Atlas (Recommended — Zero Local Install)

1. Sign up for a free cluster at [https://www.mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Create an **M0 Free Shared Cluster**.
3. Under **Database Access**, create a database user with a strong password.
4. Under **Network Access**, add your current IP (or `0.0.0.0/0` for local development testing).
5. Click **Connect → Drivers** and copy your connection string.
6. Set `MONGO_URI` in `server/.env`:

   ```env
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/stylehub?retryWrites=true&w=majority
   ```

---

## Option B: Local MongoDB Community Server

1. Download and install **MongoDB Community Server** from [https://www.mongodb.com/try/download/community](https://www.mongodb.com/try/download/community).
2. Start the MongoDB service:
   - **Windows**: `net start MongoDB` (or start via Services → `MongoDB Server`).
   - **macOS (Homebrew)**: `brew services start mongodb-community`
   - **Linux**: `sudo systemctl start mongod`
3. Use the local connection string in `server/.env`:

   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/stylehub
   ```

---

## Initialize & Seed Collections

Once `MONGO_URI` is configured and MongoDB is reachable:

```bash
cd stylehub
npm run seed
```

`server/seed.js` is idempotent — running it again will safely sync categories and coupons without duplicating products or users.

---

## Collections & Relationships

| Collection | Key Fields & Relationships |
|---|---|
| `users` | `name`, `email` (unique), `password` (bcrypt hashed), `role` (`customer` \| `admin`), `addresses[]`, `resetPasswordToken` |
| `categories` | `name`, `slug` (unique), `gender` (`men` \| `women` \| `kids`), `displayOrder` |
| `products` | `name`, `slug` (unique), `brand`, `gender`, `category` (`ref: Category`), `originalPrice`, `discountedPrice`, `discountPercent`, `images[]`, `sizes[]`, `colors[]`, `stock`, `rating`, `numReviews`, `soldCount`, `specifications[]` |
| `carts` | `user` (`ref: User`, unique), `items[]` (`product ref: Product`, `quantity`, `size`, `color`) |
| `wishlists` | `user` (`ref: User`, unique), `products[]` (`ref: Product`) |
| `orders` | `orderId` (unique), `user` (`ref: User`), `items[]`, `shippingAddress`, `paymentMethod`, `paymentStatus`, `paymentRef` (`ref: Payment`), `orderStatus`, `statusHistory[]`, `cancellation`, `returnRequest` |
| `reviews` | `product` (`ref: Product`), `user` (`ref: User`), `rating` (1–5), `title`, `comment`, `isVerifiedPurchase` — unique compound index `(product, user)` auto-recalculates `Product.rating` & `numReviews` |
| `coupons` | `code` (unique uppercase), `discountType` (`percentage` \| `fixed`), `discountValue`, `minOrderAmount`, `maxDiscountAmount`, `usageLimit`, `usedCount`, `expiresAt`, `isActive` |
| `payments` | `order` (`ref: Order`), `user` (`ref: User`), `amount`, `method`, `status`, `mode` (`test` \| `live`), `razorpayOrderId`, `razorpayPaymentId`, `transactionReference` (**no card numbers or CVVs stored**) |
