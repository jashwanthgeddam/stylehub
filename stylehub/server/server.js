import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { existsSync } from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

import connectDB from './config/db.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import productRoutes from './routes/productRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import couponRoutes from './routes/couponRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import { createLocalApiRouter } from './routes/localApiRouter.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');

const app = express();

// Trust reverse proxies (Railway, Render, Cloudflare, Nginx) for rate limiting & req.protocol
app.set('trust proxy', 1);

// Security headers (configured to allow Unsplash images, Google Fonts & Razorpay checkout)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://checkout.razorpay.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://images.unsplash.com', 'https://res.cloudinary.com', 'https:'],
        connectSrc: ["'self'", 'https://api.razorpay.com', 'https://lumberjack.razorpay.com'],
        frameSrc: ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
      },
    },
  })
);

// CORS — allow same-origin requests (public domains & LAN IPs), plus configured CLIENT_URL & local dev
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';
const allowedOrigins = new Set(
  [
    ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map((u) => u.trim()) : []),
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    `http://localhost:${PORT}`,
    `http://127.0.0.1:${PORT}`,
  ].filter(Boolean)
);

const isPrivateLanOrigin = (origin) => {
  try {
    const parsed = new URL(origin);
    const host = parsed.hostname;
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host) ||
      /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(host)
    );
  } catch {
    return false;
  }
};

app.use((req, res, next) =>
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      // Allow same-origin requests on any deployed public domain or LAN IP
      const requestHost = req.headers['x-forwarded-host'] || req.headers.host;
      try {
        const originHost = new URL(origin).host;
        if (requestHost && originHost === String(requestHost).split(',')[0].trim()) {
          return callback(null, true);
        }
      } catch {
        // Invalid origin falls through to rejection
      }
      if (process.env.ALLOW_LAN_CORS !== 'false' && isPrivateLanOrigin(origin)) {
        return callback(null, true);
      }
      const err = new Error(`Origin not allowed by CORS: ${origin}`);
      err.statusCode = 403;
      return callback(err);
    },
    credentials: true,
  })(req, res, next)
);

// Logging & rate limiting
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many requests, please try again shortly.' },
  })
);

// Body parsers
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Static local uploads fallback
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const startServer = async () => {
  try {
    const dbInfo = await connectDB();
    const dbMode = dbInfo?.mode || 'mongo';

    // Health check
    app.get('/api/health', (_req, res) => {
      res.json({
        status: 'ok',
        service: 'STYLEHUB API',
        database: dbMode,
        timestamp: new Date().toISOString(),
      });
    });

    if (dbMode === 'local') {
      app.use('/api', createLocalApiRouter());
    } else {
      app.use('/api/auth', authRoutes);
      app.use('/api/categories', categoryRoutes);
      app.use('/api/products', productRoutes);
      app.use('/api/cart', cartRoutes);
      app.use('/api/wishlist', wishlistRoutes);
      app.use('/api/orders', orderRoutes);
      app.use('/api/payments', paymentRoutes);
      app.use('/api/reviews', reviewRoutes);
      app.use('/api/coupons', couponRoutes);
      app.use('/api/admin', adminRoutes);
      app.use('/api/contact', contactRoutes);
    }

    // Serve the built storefront from the API server for single-origin deployments.
    if (existsSync(path.join(clientDistPath, 'index.html'))) {
      app.use(express.static(clientDistPath));
      app.get('*', (req, res, next) => {
        if (req.path === '/api' || req.path.startsWith('/api/')) {
          return next();
        }
        return res.sendFile(path.join(clientDistPath, 'index.html'));
      });
    }

    // Error handlers
    app.use(notFound);
    app.use(errorHandler);

    app.listen(PORT, HOST, () => {
      console.log(`STYLEHUB server running on http://localhost:${PORT} (DB mode: ${dbMode})`);
      const nets = os.networkInterfaces();
      for (const list of Object.values(nets)) {
        for (const info of list || []) {
          if (info.family === 'IPv4' && !info.internal) {
            console.log(`Network (Wi-Fi/LAN) : http://${info.address}:${PORT}  (Hub: /hub)`);
          }
        }
      }
      if (dbMode === 'local') {
        console.log('Built-in catalog active: 26 products, 19 categories, 4 coupons ready.');
        console.log('Admin Login    : admin@stylehub.com / Admin@12345');
        console.log('Customer Login : customer@stylehub.com / Customer@123');
      }
    });
  } catch (err) {
    console.error('Failed to start STYLEHUB server:', err.message);
    process.exit(1);
  }
};

startServer();
