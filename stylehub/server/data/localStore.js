import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import categoriesData from './categories.js';
import productsData from './products.js';
import couponsData from './coupons.js';
import { generateOrderId } from '../utils/orderId.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, 'local-db.json');

export const newId = () => crypto.randomBytes(12).toString('hex');

const computeDiscountPercent = (originalPrice, discountedPrice) => {
  const orig = Number(originalPrice) || 0;
  const disc = Number(discountedPrice ?? orig) || 0;
  if (orig > 0 && disc <= orig) {
    return Math.round(((orig - disc) / orig) * 100);
  }
  return 0;
};

export const recalcProductRating = (db, productId) => {
  const product = db.products.find((p) => p._id === productId);
  if (!product) return;
  const matching = db.reviews.filter((r) => r.product === productId);
  if (matching.length === 0) {
    product.rating = 0;
    product.numReviews = 0;
  } else {
    const sum = matching.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    product.rating = Math.round((sum / matching.length) * 10) / 10;
    product.numReviews = matching.length;
  }
};

const createInitialSeed = () => {
  const now = new Date();
  const isoAt = (offsetMs = 0) => new Date(now.getTime() + offsetMs).toISOString();

  const adminId = newId();
  const customerId = newId();

  const users = [
    {
      _id: adminId,
      name: 'STYLEHUB Administrator',
      email: 'admin@stylehub.com',
      password: bcrypt.hashSync(process.env.SEED_ADMIN_PASSWORD || 'Admin@12345', 10),
      phone: '9876543210',
      role: 'admin',
      avatar: '',
      addresses: [],
      createdAt: isoAt(-30 * 86400000),
      updatedAt: isoAt(-30 * 86400000),
    },
    {
      _id: customerId,
      name: 'Ananya Sharma',
      email: 'customer@stylehub.com',
      password: bcrypt.hashSync(process.env.SEED_CUSTOMER_PASSWORD || 'Customer@123', 10),
      phone: '9820123456',
      role: 'customer',
      avatar: '',
      addresses: [
        {
          fullName: 'Ananya Sharma',
          phone: '9820123456',
          addressLine: '42 Linking Road, Bandra West',
          city: 'Mumbai',
          state: 'Maharashtra',
          pinCode: '400050',
          isDefault: true,
        },
      ],
      createdAt: isoAt(-20 * 86400000),
      updatedAt: isoAt(-20 * 86400000),
    },
  ];

  const categories = categoriesData.map((cat, idx) => ({
    _id: newId(),
    ...cat,
    isActive: true,
    createdAt: isoAt(-60 * 86400000 + idx * 1000),
    updatedAt: isoAt(-60 * 86400000 + idx * 1000),
  }));
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));

  const products = productsData.map((item, idx) => {
    const cat = catBySlug.get(item.categorySlug);
    const originalPrice = Number(item.originalPrice);
    const discountedPrice = Number(item.discountedPrice ?? originalPrice);
    const discountPercent = computeDiscountPercent(originalPrice, discountedPrice);
    return {
      _id: newId(),
      name: item.name,
      slug: item.slug.toLowerCase(),
      sku: `SH-${item.gender[0].toUpperCase()}-${String(10001 + idx)}`,
      description: item.description,
      brand: item.brand || 'STYLEHUB Atelier',
      gender: item.gender,
      category: cat?._id || null,
      categorySlug: item.categorySlug.toLowerCase(),
      categoryName: item.categoryName || cat?.name || item.categorySlug,
      productType: item.productType || item.categoryName || '',
      originalPrice,
      discountedPrice: discountedPrice <= originalPrice ? discountedPrice : originalPrice,
      discountPercent,
      images: item.images || [],
      sizes: item.sizes || ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      colors: item.colors || [{ name: 'Black', hex: '#111111' }],
      stock: Number(item.stock ?? 25),
      rating: 0,
      numReviews: 0,
      soldCount: Number(item.soldCount ?? 0),
      specifications: item.specifications || [],
      tags: item.tags || [],
      isNewArrival: Boolean(item.isNewArrival),
      isTrending: Boolean(item.isTrending),
      isBestSeller: Boolean(item.isBestSeller),
      isFeatured: Boolean(item.isFeatured),
      isOnSale: Boolean(item.isOnSale || discountPercent >= 15),
      isActive: true,
      createdAt: isoAt(-(productsData.length - idx) * 3600000),
      updatedAt: isoAt(-(productsData.length - idx) * 3600000),
    };
  });

  const coupons = couponsData.map((c) => ({
    _id: newId(),
    code: c.code.toUpperCase(),
    description: c.description,
    discountType: c.discountType,
    discountValue: Number(c.discountValue),
    minOrderAmount: Number(c.minOrderAmount || 0),
    maxDiscountAmount: c.maxDiscountAmount != null ? Number(c.maxDiscountAmount) : null,
    usageLimit: c.usageLimit != null ? Number(c.usageLimit) : null,
    usedCount: 0,
    expiresAt: new Date(c.expiresAt).toISOString(),
    isActive: Boolean(c.isActive),
    createdAt: isoAt(-30 * 86400000),
    updatedAt: isoAt(-30 * 86400000),
  }));

  const sampleReviewTemplates = [
    {
      rating: 5,
      title: 'Exceptional fabric quality',
      comment:
        'The drape and stitching genuinely feel like a luxury boutique piece. Fits true to size.',
    },
    {
      rating: 4,
      title: 'Refined everyday essential',
      comment:
        'Love the neutral beige tone—pairs effortlessly with my wardrobe. Fast delivery too.',
    },
    {
      rating: 5,
      title: 'Worth every rupee',
      comment:
        'Arrived neatly packed in minimalist tissue. Already ordered a second colourway.',
    },
  ];

  const reviews = products.map((prod, idx) => {
    const tpl = sampleReviewTemplates[idx % sampleReviewTemplates.length];
    return {
      _id: newId(),
      product: prod._id,
      user: customerId,
      userName: 'Ananya Sharma',
      rating: tpl.rating,
      title: tpl.title,
      comment: tpl.comment,
      isVerifiedPurchase: true,
      createdAt: isoAt(-(idx + 1) * 86400000),
      updatedAt: isoAt(-(idx + 1) * 86400000),
    };
  });

  // Sample Orders + Payments
  const orders = [];
  const payments = [];
  if (products.length >= 12) {
    const p1 = products[0];
    const p2 = products[11];
    const total1 = p1.discountedPrice + p2.discountedPrice;
    const order1Id = newId();
    const pay1Id = newId();
    const ord1Date = isoAt(-12 * 86400000);

    orders.push({
      _id: order1Id,
      orderId: generateOrderId(),
      user: customerId,
      items: [
        {
          product: p1._id,
          name: p1.name,
          slug: p1.slug,
          image: p1.images[0],
          size: 'M',
          color: p1.colors[0].name,
          quantity: 1,
          originalPrice: p1.originalPrice,
          price: p1.discountedPrice,
        },
        {
          product: p2._id,
          name: p2.name,
          slug: p2.slug,
          image: p2.images[0],
          size: 'S',
          color: p2.colors[0].name,
          quantity: 1,
          originalPrice: p2.originalPrice,
          price: p2.discountedPrice,
        },
      ],
      shippingAddress: {
        fullName: 'Ananya Sharma',
        email: 'customer@stylehub.com',
        phone: '9820123456',
        addressLine: '42 Linking Road, Bandra West',
        city: 'Mumbai',
        state: 'Maharashtra',
        pinCode: '400050',
      },
      paymentMethod: 'RAZORPAY',
      paymentStatus: 'Paid',
      paymentRef: pay1Id,
      subtotal: p1.originalPrice + p2.originalPrice,
      productDiscount: p1.originalPrice + p2.originalPrice - total1,
      couponCode: '',
      couponDiscount: 0,
      deliveryCharge: 0,
      totalAmount: total1,
      orderStatus: 'Delivered',
      statusHistory: [
        { status: 'Order Placed', note: 'Order received by STYLEHUB.', timestamp: ord1Date },
        { status: 'Confirmed', note: 'Payment verified in test mode.', timestamp: ord1Date },
        { status: 'Packed', note: 'Carefully packed at Mumbai studio.', timestamp: isoAt(-11 * 86400000) },
        { status: 'Shipped', note: 'Handed to express courier.', timestamp: isoAt(-10 * 86400000) },
        { status: 'Out for Delivery', note: 'Out for delivery in Bandra West.', timestamp: isoAt(-9 * 86400000) },
        { status: 'Delivered', note: 'Delivered successfully.', timestamp: isoAt(-9 * 86400000) },
      ],
      cancellation: { requested: false, reason: '', cancelledAt: null },
      returnRequest: { requested: false, status: 'None', reason: '', requestedAt: null, resolvedAt: null },
      estimatedDelivery: isoAt(-9 * 86400000),
      createdAt: ord1Date,
      updatedAt: isoAt(-9 * 86400000),
    });

    payments.push({
      _id: pay1Id,
      order: order1Id,
      user: customerId,
      amount: total1,
      currency: 'INR',
      method: 'RAZORPAY',
      status: 'Captured',
      mode: 'test',
      razorpayOrderId: 'order_sim_demo001',
      razorpayPaymentId: 'pay_sim_demo001',
      transactionReference: 'pay_sim_demo001',
      paidAt: ord1Date,
      createdAt: ord1Date,
      updatedAt: ord1Date,
    });

    const p3 = products[5];
    const order2Id = newId();
    const pay2Id = newId();
    const ord2Date = isoAt(-2 * 86400000);

    orders.push({
      _id: order2Id,
      orderId: generateOrderId(),
      user: customerId,
      items: [
        {
          product: p3._id,
          name: p3.name,
          slug: p3.slug,
          image: p3.images[0],
          size: 'L',
          color: p3.colors[0].name,
          quantity: 1,
          originalPrice: p3.originalPrice,
          price: p3.discountedPrice,
        },
      ],
      shippingAddress: {
        fullName: 'Ananya Sharma',
        email: 'customer@stylehub.com',
        phone: '9820123456',
        addressLine: '42 Linking Road, Bandra West',
        city: 'Mumbai',
        state: 'Maharashtra',
        pinCode: '400050',
      },
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      paymentRef: pay2Id,
      subtotal: p3.originalPrice,
      productDiscount: p3.originalPrice - p3.discountedPrice,
      couponCode: '',
      couponDiscount: 0,
      deliveryCharge: 0,
      totalAmount: p3.discountedPrice,
      orderStatus: 'Shipped',
      statusHistory: [
        { status: 'Order Placed', note: 'Order received by STYLEHUB.', timestamp: ord2Date },
        { status: 'Confirmed', note: 'Confirmed for Cash on Delivery.', timestamp: ord2Date },
        { status: 'Packed', note: 'Packed at studio.', timestamp: isoAt(-1 * 86400000) },
        { status: 'Shipped', note: 'In transit to Mumbai hub.', timestamp: isoAt(-1 * 86400000) },
      ],
      cancellation: { requested: false, reason: '', cancelledAt: null },
      returnRequest: { requested: false, status: 'None', reason: '', requestedAt: null, resolvedAt: null },
      estimatedDelivery: isoAt(2 * 86400000),
      createdAt: ord2Date,
      updatedAt: isoAt(-1 * 86400000),
    });

    payments.push({
      _id: pay2Id,
      order: order2Id,
      user: customerId,
      amount: p3.discountedPrice,
      currency: 'INR',
      method: 'COD',
      status: 'Pending',
      mode: 'test',
      razorpayOrderId: '',
      razorpayPaymentId: '',
      transactionReference: 'COD-DEMO-002',
      paidAt: null,
      createdAt: ord2Date,
      updatedAt: ord2Date,
    });
  }

  const db = {
    users,
    categories,
    products,
    coupons,
    reviews,
    carts: [],
    wishlists: [],
    orders,
    payments,
    contactMessages: [],
    newsletterSubscriptions: [],
  };

  for (const prod of db.products) {
    recalcProductRating(db, prod._id);
  }

  return db;
};

let cachedDB = null;

export const loadLocalDB = () => {
  if (cachedDB) return cachedDB;

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.products) && parsed.products.length > 0) {
        cachedDB = {
          users: parsed.users || [],
          categories: parsed.categories || [],
          products: parsed.products || [],
          coupons: parsed.coupons || [],
          reviews: parsed.reviews || [],
          carts: parsed.carts || [],
          wishlists: parsed.wishlists || [],
          orders: parsed.orders || [],
          payments: parsed.payments || [],
          contactMessages: parsed.contactMessages || [],
          newsletterSubscriptions: parsed.newsletterSubscriptions || [],
        };
        return cachedDB;
      }
    } catch (err) {
      console.warn('Could not read local-db.json, recreating seed:', err.message);
    }
  }

  cachedDB = createInitialSeed();
  saveLocalDB();
  return cachedDB;
};

export const saveLocalDB = () => {
  if (!cachedDB) return;
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(cachedDB, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
};

export { computeDiscountPercent };
