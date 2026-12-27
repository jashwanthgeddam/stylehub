import crypto from 'crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  loadLocalDB,
  saveLocalDB,
  newId,
  computeDiscountPercent,
  recalcProductRating,
} from '../data/localStore.js';
import { generateToken } from '../utils/generateToken.js';
import { generateOrderId, calculateDeliveryCharge } from '../utils/orderId.js';
import normalizePhone from '../utils/normalizePhone.js';
import { uploadImageBuffer } from '../config/cloudinary.js';
import { uploadMultipleImages } from '../middleware/upload.js';

const ORDER_STATUSES = [
  'Order Placed',
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const slugify = (str) =>
  String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || '',
  role: user.role,
  avatar: user.avatar || '',
  addresses: user.addresses || [],
  createdAt: user.createdAt,
});

const computeCouponDiscount = (coupon, subtotal) => {
  if (!coupon.isActive) return { valid: false, message: 'This coupon is currently inactive.' };
  if (new Date(coupon.expiresAt) < new Date()) {
    return { valid: false, message: 'This coupon has expired.' };
  }
  if (coupon.usageLimit != null && (coupon.usedCount || 0) >= coupon.usageLimit) {
    return { valid: false, message: 'This coupon has reached its usage limit.' };
  }
  if (subtotal < (coupon.minOrderAmount || 0)) {
    return {
      valid: false,
      message: `Minimum order value of ₹${coupon.minOrderAmount} required for ${coupon.code}.`,
    };
  }
  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscountAmount != null && discount > coupon.maxDiscountAmount) {
      discount = coupon.maxDiscountAmount;
    }
  } else {
    discount = Math.round(coupon.discountValue);
  }
  discount = Math.min(discount, subtotal);
  return { valid: true, discount };
};

const calculateLocalOrderPricing = (db, items, couponCode) => {
  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error('Your order has no items.');
    err.statusCode = 400;
    throw err;
  }

  let originalSubtotal = 0;
  let discountedSubtotal = 0;
  const orderItems = [];

  for (const item of items) {
    const product = db.products.find((p) => p._id === item?.productId && p.isActive !== false);
    if (!product) {
      const err = new Error('One or more products are unavailable.');
      err.statusCode = 404;
      throw err;
    }

    const qty = Math.max(1, Math.min(20, Math.floor(Number(item.quantity) || 1)));
    if (product.stock < qty) {
      const err = new Error(`Insufficient stock for ${product.name}. Only ${product.stock} left.`);
      err.statusCode = 400;
      throw err;
    }

    originalSubtotal += product.originalPrice * qty;
    discountedSubtotal += product.discountedPrice * qty;

    orderItems.push({
      product: product._id,
      name: product.name,
      slug: product.slug,
      image: product.images?.[0] || '',
      size: item.size || product.sizes?.[0] || 'M',
      color: item.color || product.colors?.[0]?.name || 'Black',
      quantity: qty,
      originalPrice: product.originalPrice,
      price: product.discountedPrice,
    });
  }

  const productDiscount = Math.max(0, originalSubtotal - discountedSubtotal);
  let appliedCoupon = null;
  let couponDiscount = 0;

  if (couponCode && String(couponCode).trim()) {
    const coupon = db.coupons.find(
      (c) => c.code === String(couponCode).trim().toUpperCase()
    );
    if (!coupon) {
      const err = new Error('Invalid coupon code.');
      err.statusCode = 400;
      throw err;
    }
    const calc = computeCouponDiscount(coupon, discountedSubtotal);
    if (!calc.valid) {
      const err = new Error(calc.message);
      err.statusCode = 400;
      throw err;
    }
    appliedCoupon = coupon;
    couponDiscount = calc.discount;
  }

  const deliveryCharge = calculateDeliveryCharge(discountedSubtotal - couponDiscount);
  const totalAmount = Math.max(0, discountedSubtotal - couponDiscount + deliveryCharge);

  return {
    orderItems,
    originalSubtotal,
    discountedSubtotal,
    productDiscount,
    appliedCoupon,
    couponDiscount,
    deliveryCharge,
    totalAmount,
  };
};

const restoreLocalStock = (db, items) => {
  for (const item of items) {
    const prod = db.products.find((p) => p._id === (item.product || item.productId));
    const qty = Number(item.quantity) || 0;
    if (prod && qty > 0) {
      prod.stock += qty;
      prod.soldCount = Math.max(0, (prod.soldCount || 0) - qty);
    }
  }
};

const createLocalAuthMiddleware = (db) => {
  const protect = (req, res, next) => {
    try {
      const header = req.headers.authorization;
      const token = header && header.startsWith('Bearer ') ? header.split(' ')[1] : null;
      if (!token) {
        return res.status(401).json({ message: 'Not authorized. Please log in.' });
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = db.users.find((u) => u._id === decoded.id);
      if (!user) {
        return res.status(401).json({ message: 'Account no longer exists.' });
      }
      req.user = user;
      return next();
    } catch {
      return res.status(401).json({ message: 'Invalid or expired session token.' });
    }
  };

  const optionalAuth = (req, _res, next) => {
    try {
      const header = req.headers.authorization;
      if (header && header.startsWith('Bearer ')) {
        const token = header.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = db.users.find((u) => u._id === decoded.id) || null;
      }
    } catch {
      req.user = null;
    }
    next();
  };

  const authorize = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Access denied. Administrator privileges required.',
      });
    }
    return next();
  };

  return { protect, optionalAuth, authorize };
};

const populateCartItems = (db, cart) => {
  if (!cart) return [];
  const populated = [];
  for (const item of cart.items || []) {
    const p = db.products.find((prod) => prod._id === item.product);
    if (!p) continue;
    populated.push({
      _id: item._id,
      quantity: item.quantity,
      size: item.size,
      color: item.color,
      product: {
        _id: p._id,
        name: p.name,
        slug: p.slug,
        images: p.images,
        originalPrice: p.originalPrice,
        discountedPrice: p.discountedPrice,
        discountPercent: p.discountPercent,
        sizes: p.sizes,
        colors: p.colors,
        stock: p.stock,
        brand: p.brand,
        categoryName: p.categoryName,
        gender: p.gender,
      },
    });
  }
  return populated;
};

const populateWishlistProducts = (db, wishlist) => {
  if (!wishlist) return [];
  return (wishlist.products || [])
    .map((pid) => db.products.find((p) => p._id === pid))
    .filter(Boolean)
    .map((p) => ({
      _id: p._id,
      name: p.name,
      slug: p.slug,
      images: p.images,
      originalPrice: p.originalPrice,
      discountedPrice: p.discountedPrice,
      discountPercent: p.discountPercent,
      rating: p.rating,
      numReviews: p.numReviews,
      sizes: p.sizes,
      colors: p.colors,
      stock: p.stock,
      brand: p.brand,
      categoryName: p.categoryName,
      gender: p.gender,
    }));
};

const populateOrder = (db, order, includeUser = false) => {
  const pay = order.paymentRef ? db.payments.find((p) => p._id === order.paymentRef) : null;
  const userObj = includeUser ? db.users.find((u) => u._id === order.user) : null;
  return {
    ...order,
    paymentRef: pay
      ? {
          _id: pay._id,
          method: pay.method,
          status: pay.status,
          transactionReference: pay.transactionReference,
          razorpayPaymentId: pay.razorpayPaymentId,
          mode: pay.mode,
          paidAt: pay.paidAt,
        }
      : null,
    ...(includeUser
      ? {
          user: userObj
            ? { _id: userObj._id, name: userObj.name, email: userObj.email, phone: userObj.phone }
            : order.user,
        }
      : {}),
  };
};

export const createLocalApiRouter = () => {
  const db = loadLocalDB();
  const router = express.Router();
  const { protect, optionalAuth, authorize } = createLocalAuthMiddleware(db);

  // ==================== AUTH ====================
  router.post('/auth/register', (req, res) => {
    const { name, email, password, phone = '' } = req.body || {};
    if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
      return res.status(400).json({ message: 'Please provide valid name, email, and password (6+ chars).' });
    }
    const cleanEmail = email.toLowerCase().trim();
    const normalizedPhone = normalizePhone(phone);
    if (db.users.some((u) => u.email === cleanEmail)) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    if (normalizedPhone && db.users.some((u) => u.phone === normalizedPhone)) {
      return res.status(409).json({ message: 'An account with this phone number already exists.' });
    }
    const now = new Date().toISOString();
    const user = {
      _id: newId(),
      name: name.trim(),
      email: cleanEmail,
      password: bcrypt.hashSync(password, 10),
      phone: normalizedPhone,
      role: 'customer',
      avatar: '',
      addresses: [],
      createdAt: now,
      updatedAt: now,
    };
    db.users.push(user);
    saveLocalDB();
    const token = generateToken(user._id, user.role);
    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: formatUser(user),
    });
  });

  router.post('/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    const user = db.users.find((u) => u.email === String(email || '').toLowerCase().trim());
    if (!user || !password || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    const token = generateToken(user._id, user.role);
    return res.json({
      message: `Welcome back, ${user.name.split(' ')[0]}!`,
      token,
      user: formatUser(user),
    });
  });

  router.post('/auth/login/phone', (req, res) => {
    const rawPhone = String(req.body?.phone || '').trim();
    const phone = normalizePhone(rawPhone);
    const password = req.body?.password || '';
    const matches = db.users.filter((u) => u.phone === phone || u.phone === rawPhone);
    if (matches.length !== 1 || !bcrypt.compareSync(password, matches[0].password)) {
      return res.status(401).json({ message: 'Invalid mobile number or password.' });
    }
    const user = matches[0];
    const token = generateToken(user._id, user.role);
    return res.json({
      message: `Welcome back, ${user.name.split(' ')[0]}!`,
      token,
      user: formatUser(user),
    });
  });

  router.get('/auth/me', protect, (req, res) => {
    res.json({ user: formatUser(req.user) });
  });

  router.put('/auth/profile', protect, (req, res) => {
    const { name, phone, addresses } = req.body || {};
    if (name !== undefined) req.user.name = String(name).trim();
    if (phone !== undefined) {
      const normalized = normalizePhone(phone);
      if (normalized && db.users.some((u) => u.phone === normalized && u._id !== req.user._id)) {
        return res.status(409).json({ message: 'An account with this phone number already exists.' });
      }
      req.user.phone = normalized;
    }
    if (Array.isArray(addresses)) req.user.addresses = addresses;
    req.user.updatedAt = new Date().toISOString();
    saveLocalDB();
    return res.json({ message: 'Profile updated successfully.', user: formatUser(req.user) });
  });

  router.put('/auth/change-password', protect, (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (!bcrypt.compareSync(currentPassword || '', req.user.password)) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }
    req.user.password = bcrypt.hashSync(newPassword, 10);
    req.user.updatedAt = new Date().toISOString();
    saveLocalDB();
    return res.json({ message: 'Password updated successfully.' });
  });

  router.post('/auth/forgot-password', (req, res) => {
    const email = String(req.body?.email || '').toLowerCase().trim();
    const user = db.users.find((u) => u.email === email);
    if (!user) {
      return res.json({
        message: 'If an account matches that email, a password reset link has been generated.',
      });
    }
    const resetToken = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordExpire = Date.now() + 30 * 60 * 1000;
    saveLocalDB();
    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;
    return res.json({
      message: 'Password reset instructions have been generated.',
      ...(process.env.NODE_ENV !== 'production' ? { resetToken, resetUrl } : {}),
    });
  });

  router.post('/auth/reset-password/:token', (req, res) => {
    const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = db.users.find(
      (u) => u.resetPasswordToken === hashed && u.resetPasswordExpire > Date.now()
    );
    if (!user) {
      return res.status(400).json({ message: 'Reset token is invalid or has expired.' });
    }
    if (!req.body?.password || req.body.password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    user.password = bcrypt.hashSync(req.body.password, 10);
    delete user.resetPasswordToken;
    delete user.resetPasswordExpire;
    saveLocalDB();
    const token = generateToken(user._id, user.role);
    return res.json({
      message: 'Password reset successful. You are now logged in.',
      token,
      user: formatUser(user),
    });
  });

  // ==================== CATEGORIES ====================
  router.get('/categories', (req, res) => {
    let cats = db.categories.filter((c) => c.isActive !== false);
    if (req.query.gender && ['men', 'women', 'kids'].includes(req.query.gender.toLowerCase())) {
      cats = cats.filter((c) => c.gender === req.query.gender.toLowerCase());
    }
    cats.sort((a, b) => a.gender.localeCompare(b.gender) || (a.displayOrder || 0) - (b.displayOrder || 0));
    res.json({
      categories: cats,
      grouped: {
        men: cats.filter((c) => c.gender === 'men'),
        women: cats.filter((c) => c.gender === 'women'),
        kids: cats.filter((c) => c.gender === 'kids'),
      },
    });
  });

  // ==================== PRODUCTS ====================
  router.get('/products', optionalAuth, (req, res) => {
    const {
      gender,
      category,
      search,
      minPrice,
      maxPrice,
      size,
      color,
      brand,
      minRating,
      sale,
      newArrival,
      trending,
      bestSeller,
      featured,
      sort = 'newest',
      page = 1,
      limit = 12,
      includeInactive,
    } = req.query;

    const activeProducts = db.products.filter((p) => p.isActive !== false);
    let list =
      includeInactive === 'true' && req.user?.role === 'admin'
        ? [...db.products]
        : [...activeProducts];

    if (gender && ['men', 'women', 'kids'].includes(gender.toLowerCase())) {
      list = list.filter((p) => p.gender === gender.toLowerCase());
    }
    if (category) {
      const slugs = new Set(category.split(',').map((s) => s.trim().toLowerCase()));
      list = list.filter((p) => slugs.has(p.categorySlug));
    }
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      list = list.filter(
        (p) =>
          regex.test(p.name) ||
          regex.test(p.brand) ||
          regex.test(p.categoryName) ||
          regex.test(p.productType) ||
          regex.test(p.description) ||
          (p.tags || []).some((t) => regex.test(t))
      );
    }
    if (minPrice !== undefined && minPrice !== '') {
      list = list.filter((p) => p.discountedPrice >= Number(minPrice));
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      list = list.filter((p) => p.discountedPrice <= Number(maxPrice));
    }
    if (size) {
      const sizes = size.split(',').map((s) => s.trim().toUpperCase());
      list = list.filter((p) => (p.sizes || []).some((s) => sizes.includes(s.toUpperCase())));
    }
    if (color) {
      const colors = color.split(',').map((c) => c.trim().toLowerCase());
      list = list.filter((p) => (p.colors || []).some((c) => colors.includes(c.name.toLowerCase())));
    }
    if (brand) {
      const brands = brand.split(',').map((b) => b.trim().toLowerCase());
      list = list.filter((p) => brands.includes((p.brand || '').toLowerCase()));
    }
    if (minRating) {
      list = list.filter((p) => (p.rating || 0) >= Number(minRating));
    }
    if (sale === 'true') list = list.filter((p) => p.isOnSale);
    if (newArrival === 'true') list = list.filter((p) => p.isNewArrival);
    if (trending === 'true') list = list.filter((p) => p.isTrending);
    if (bestSeller === 'true') list = list.filter((p) => p.isBestSeller);
    if (featured === 'true') list = list.filter((p) => p.isFeatured);

    if (sort === 'price_asc') list.sort((a, b) => a.discountedPrice - b.discountedPrice);
    else if (sort === 'price_desc') list.sort((a, b) => b.discountedPrice - a.discountedPrice);
    else if (sort === 'best_selling') list.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
    else if (sort === 'rating') {
      list.sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.numReviews || 0) - (a.numReviews || 0));
    } else {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    const total = list.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));
    const start = (pageNum - 1) * limitNum;
    const paged = list.slice(start, start + limitNum);

    const facetBrands = Array.from(new Set(activeProducts.map((p) => p.brand).filter(Boolean))).sort();
    const facetColors = Array.from(
      new Set(activeProducts.flatMap((p) => (p.colors || []).map((c) => c.name)).filter(Boolean))
    ).sort();

    res.json({
      products: paged,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      facets: { brands: facetBrands, colors: facetColors },
    });
  });

  router.get('/products/suggestions', (req, res) => {
    const q = (req.query.q || '').trim();
    if (!q) return res.json({ products: [], categories: [], brands: [] });
    const regex = new RegExp(escapeRegex(q), 'i');

    const products = db.products
      .filter(
        (p) =>
          p.isActive !== false &&
          (regex.test(p.name) ||
            regex.test(p.brand) ||
            regex.test(p.categoryName) ||
            regex.test(p.productType) ||
            (p.tags || []).some((t) => regex.test(t)))
      )
      .slice(0, 6)
      .map((p) => ({
        _id: p._id,
        name: p.name,
        slug: p.slug,
        images: p.images,
        discountedPrice: p.discountedPrice,
        originalPrice: p.originalPrice,
        categoryName: p.categoryName,
        gender: p.gender,
        brand: p.brand,
      }));

    const categories = db.categories
      .filter((c) => c.isActive !== false && regex.test(c.name))
      .slice(0, 5)
      .map((c) => ({ _id: c._id, name: c.name, slug: c.slug, gender: c.gender }));

    const brands = Array.from(
      new Set(db.products.filter((p) => p.isActive !== false && regex.test(p.brand)).map((p) => p.brand))
    ).slice(0, 4);

    return res.json({ products, categories, brands });
  });

  router.get('/products/check-pincode/:pin', (req, res) => {
    const pin = String(req.params.pin || '').trim();
    if (!/^\d{6}$/.test(pin)) {
      return res.status(400).json({ message: 'Please enter a valid 6-digit PIN code.' });
    }
    const firstDigit = Number(pin[0]);
    const estimatedDays = firstDigit <= 2 ? 3 : firstDigit <= 5 ? 4 : 5;
    const estDate = new Date();
    estDate.setDate(estDate.getDate() + estimatedDays);
    return res.json({
      available: true,
      pinCode: pin,
      codAvailable: true,
      expressAvailable: firstDigit <= 4,
      estimatedDays,
      estimatedDate: estDate.toISOString(),
      message: `Delivery available to ${pin}. Estimated arrival in ${estimatedDays}-${estimatedDays + 1} business days.`,
    });
  });

  router.post('/products/upload', protect, authorize('admin'), uploadMultipleImages, async (req, res, next) => {
    try {
      const files = req.files || (req.file ? [req.file] : []);
      if (!files.length) {
        return res.status(400).json({ message: 'Please select at least one image file.' });
      }
      const uploads = await Promise.all(files.map((file) => uploadImageBuffer(file, req)));
      return res.json({ message: 'Images uploaded successfully.', urls: uploads.map((u) => u.url) });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/products', protect, authorize('admin'), (req, res) => {
    const {
      name,
      description,
      brand,
      gender,
      categorySlug,
      productType,
      originalPrice,
      discountedPrice,
      images,
      sizes,
      colors,
      stock,
      specifications,
      tags,
      isNewArrival,
      isTrending,
      isBestSeller,
      isFeatured,
      isOnSale,
    } = req.body || {};

    if (!name?.trim() || !description?.trim() || !['men', 'women', 'kids'].includes(gender) || !categorySlug || !Array.isArray(images) || images.length === 0) {
      return res.status(400).json({ message: 'Please fill all required product fields including at least one image.' });
    }

    const cat = db.categories.find((c) => c.slug === categorySlug.toLowerCase());
    const baseSlug = slugify(name);
    const exists = db.products.some((p) => p.slug === baseSlug);
    const slug = exists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
    const orig = Number(originalPrice);
    const disc = Number(discountedPrice ?? orig);
    const pct = computeDiscountPercent(orig, disc);
    const now = new Date().toISOString();

    const product = {
      _id: newId(),
      name: name.trim(),
      slug,
      sku: `SH-${gender.toUpperCase().slice(0, 1)}-${Date.now().toString().slice(-5)}`,
      description: description.trim(),
      brand: brand || 'STYLEHUB Atelier',
      gender,
      category: cat?._id || null,
      categorySlug: categorySlug.toLowerCase(),
      categoryName: cat?.name || categorySlug,
      productType: productType || cat?.name || '',
      originalPrice: orig,
      discountedPrice: disc <= orig ? disc : orig,
      discountPercent: pct,
      images,
      sizes: sizes?.length ? sizes : ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      colors: colors?.length ? colors : [{ name: 'Black', hex: '#111111' }],
      stock: Number(stock ?? 20),
      rating: 0,
      numReviews: 0,
      soldCount: 0,
      specifications: specifications || [],
      tags: tags || [],
      isNewArrival: Boolean(isNewArrival),
      isTrending: Boolean(isTrending),
      isBestSeller: Boolean(isBestSeller),
      isFeatured: Boolean(isFeatured),
      isOnSale: Boolean(isOnSale || pct >= 15),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    db.products.unshift(product);
    saveLocalDB();
    return res.status(201).json({ message: 'Product created successfully.', product });
  });

  router.put('/products/:id', protect, authorize('admin'), (req, res) => {
    const product = db.products.find((p) => p._id === req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    const updatable = [
      'name', 'description', 'brand', 'gender', 'productType',
      'originalPrice', 'discountedPrice', 'images', 'sizes', 'colors',
      'stock', 'specifications', 'tags', 'isNewArrival', 'isTrending',
      'isBestSeller', 'isFeatured', 'isOnSale', 'isActive',
    ];
    for (const field of updatable) {
      if (req.body[field] !== undefined) {
        product[field] = ['originalPrice', 'discountedPrice', 'stock'].includes(field)
          ? Number(req.body[field])
          : req.body[field];
      }
    }
    if (req.body.categorySlug) {
      const cat = db.categories.find((c) => c.slug === req.body.categorySlug.toLowerCase());
      product.categorySlug = req.body.categorySlug.toLowerCase();
      product.category = cat?._id || product.category;
      product.categoryName = cat?.name || req.body.categorySlug;
    }
    product.discountPercent = computeDiscountPercent(product.originalPrice, product.discountedPrice);
    if (product.discountedPrice > product.originalPrice) product.discountedPrice = product.originalPrice;
    if (product.discountPercent >= 15) product.isOnSale = true;
    product.updatedAt = new Date().toISOString();
    saveLocalDB();
    return res.json({ message: 'Product updated successfully.', product });
  });

  router.delete('/products/:id', protect, authorize('admin'), (req, res) => {
    const idx = db.products.findIndex((p) => p._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: 'Product not found.' });
    const [removed] = db.products.splice(idx, 1);
    db.reviews = db.reviews.filter((r) => r.product !== removed._id);
    saveLocalDB();
    return res.json({ message: 'Product deleted successfully.' });
  });

  router.get('/products/:idOrSlug', (req, res) => {
    const param = String(req.params.idOrSlug || '').toLowerCase();
    const product = db.products.find(
      (p) => p._id.toLowerCase() === param || p.slug.toLowerCase() === param
    );
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    const reviews = db.reviews
      .filter((r) => r.product === product._id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const related = db.products
      .filter(
        (p) =>
          p._id !== product._id &&
          p.isActive !== false &&
          (p.categorySlug === product.categorySlug || p.gender === product.gender)
      )
      .sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller) || (b.rating || 0) - (a.rating || 0))
      .slice(0, 4);

    return res.json({ product, reviews, related });
  });

  // ==================== CART ====================
  const getOrCreateCart = (userId) => {
    let cart = db.carts.find((c) => c.user === userId);
    if (!cart) {
      cart = { _id: newId(), user: userId, items: [] };
      db.carts.push(cart);
    }
    return cart;
  };

  router.get('/cart', protect, (req, res) => {
    const cart = getOrCreateCart(req.user._id);
    res.json({ items: populateCartItems(db, cart) });
  });

  router.post('/cart', protect, (req, res) => {
    const { productId, quantity = 1, size, color } = req.body || {};
    const product = db.products.find((p) => p._id === productId);
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    const selectedSize = size || product.sizes?.[0] || 'M';
    const selectedColor = color || product.colors?.[0]?.name || 'Black';
    const qty = Math.max(1, Math.min(20, Number(quantity) || 1));

    const cart = getOrCreateCart(req.user._id);
    const existing = cart.items.find(
      (i) => i.product === productId && i.size === selectedSize && i.color === selectedColor
    );
    if (existing) {
      existing.quantity = Math.min(20, existing.quantity + qty);
    } else {
      cart.items.push({ _id: newId(), product: productId, quantity: qty, size: selectedSize, color: selectedColor });
    }
    saveLocalDB();
    return res.status(201).json({ message: 'Added to bag.', items: populateCartItems(db, cart) });
  });

  router.put('/cart/:itemId', protect, (req, res) => {
    const { quantity, size, color } = req.body || {};
    const cart = getOrCreateCart(req.user._id);
    const idx = cart.items.findIndex((i) => i._id === req.params.itemId);
    if (idx === -1) return res.status(404).json({ message: 'Cart item not found.' });

    if (quantity !== undefined) {
      const q = Number(quantity);
      if (q <= 0) {
        cart.items.splice(idx, 1);
        saveLocalDB();
        return res.json({ message: 'Item removed from bag.', items: populateCartItems(db, cart) });
      }
      cart.items[idx].quantity = Math.min(20, q);
    }
    if (size !== undefined) cart.items[idx].size = size;
    if (color !== undefined) cart.items[idx].color = color;
    saveLocalDB();
    return res.json({ message: 'Cart updated.', items: populateCartItems(db, cart) });
  });

  router.delete('/cart/:itemId', protect, (req, res) => {
    const cart = getOrCreateCart(req.user._id);
    cart.items = cart.items.filter((i) => i._id !== req.params.itemId);
    saveLocalDB();
    return res.json({ message: 'Item removed from bag.', items: populateCartItems(db, cart) });
  });

  router.delete('/cart', protect, (req, res) => {
    const cart = getOrCreateCart(req.user._id);
    cart.items = [];
    saveLocalDB();
    return res.json({ message: 'Cart cleared.', items: [] });
  });

  router.post('/cart/sync', protect, (req, res) => {
    const { items = [] } = req.body || {};
    const cart = getOrCreateCart(req.user._id);
    for (const incoming of items) {
      const product = db.products.find((p) => p._id === incoming?.productId);
      if (!product) continue;
      const size = incoming.size || product.sizes?.[0] || 'M';
      const color = incoming.color || product.colors?.[0]?.name || 'Black';
      const qty = Math.max(1, Math.min(20, Number(incoming.quantity) || 1));
      const existing = cart.items.find(
        (i) => i.product === product._id && i.size === size && i.color === color
      );
      if (existing) existing.quantity = Math.max(existing.quantity, qty);
      else cart.items.push({ _id: newId(), product: product._id, quantity: qty, size, color });
    }
    saveLocalDB();
    return res.json({ items: populateCartItems(db, cart) });
  });

  // ==================== WISHLIST ====================
  const getOrCreateWishlist = (userId) => {
    let wl = db.wishlists.find((w) => w.user === userId);
    if (!wl) {
      wl = { _id: newId(), user: userId, products: [] };
      db.wishlists.push(wl);
    }
    return wl;
  };

  router.get('/wishlist', protect, (req, res) => {
    const wl = getOrCreateWishlist(req.user._id);
    res.json({ products: populateWishlistProducts(db, wl) });
  });

  router.post('/wishlist/toggle', protect, (req, res) => {
    const { productId } = req.body || {};
    if (!db.products.some((p) => p._id === productId)) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    const wl = getOrCreateWishlist(req.user._id);
    const exists = wl.products.includes(productId);
    wl.products = exists ? wl.products.filter((id) => id !== productId) : [productId, ...wl.products];
    saveLocalDB();
    return res.json({
      added: !exists,
      message: exists ? 'Removed from wishlist.' : 'Saved to wishlist.',
      products: populateWishlistProducts(db, wl),
    });
  });

  router.delete('/wishlist/:productId', protect, (req, res) => {
    const wl = getOrCreateWishlist(req.user._id);
    wl.products = wl.products.filter((id) => id !== req.params.productId);
    saveLocalDB();
    return res.json({ message: 'Removed from wishlist.', products: populateWishlistProducts(db, wl) });
  });

  router.post('/wishlist/sync', protect, (req, res) => {
    const { productIds = [] } = req.body || {};
    const wl = getOrCreateWishlist(req.user._id);
    for (const id of productIds) {
      if (!wl.products.includes(id) && db.products.some((p) => p._id === id)) {
        wl.products.push(id);
      }
    }
    saveLocalDB();
    return res.json({ products: populateWishlistProducts(db, wl) });
  });

  // ==================== COUPONS ====================
  router.get('/coupons/active', (_req, res) => {
    const now = new Date();
    const coupons = db.coupons
      .filter((c) => c.isActive && new Date(c.expiresAt) > now)
      .sort((a, b) => b.discountValue - a.discountValue)
      .map((c) => ({
        _id: c._id,
        code: c.code,
        description: c.description,
        discountType: c.discountType,
        discountValue: c.discountValue,
        minOrderAmount: c.minOrderAmount,
        maxDiscountAmount: c.maxDiscountAmount,
        expiresAt: c.expiresAt,
      }));
    res.json({ coupons });
  });

  router.post('/coupons/apply', (req, res) => {
    const { code, subtotal } = req.body || {};
    if (!code || !String(code).trim()) {
      return res.status(400).json({ message: 'Please enter a coupon code.' });
    }
    const coupon = db.coupons.find((c) => c.code === String(code).trim().toUpperCase());
    if (!coupon) return res.status(404).json({ message: 'Invalid coupon code.' });
    const result = computeCouponDiscount(coupon, Number(subtotal) || 0);
    if (!result.valid) return res.status(400).json({ message: result.message });
    return res.json({
      valid: true,
      code: coupon.code,
      discount: result.discount,
      description: coupon.description,
      message: `Coupon ${coupon.code} applied! You saved ₹${result.discount}.`,
    });
  });

  router.get('/coupons', protect, authorize('admin'), (_req, res) => {
    res.json({ coupons: [...db.coupons].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)) });
  });

  router.post('/coupons', protect, authorize('admin'), (req, res) => {
    const code = String(req.body?.code || '').toUpperCase().trim();
    if (!code) return res.status(400).json({ message: 'Coupon code is required.' });
    if (db.coupons.some((c) => c.code === code)) {
      return res.status(409).json({ message: 'Coupon code already exists.' });
    }
    const now = new Date().toISOString();
    const coupon = {
      _id: newId(),
      code,
      description: req.body.description || '',
      discountType: req.body.discountType === 'fixed' ? 'fixed' : 'percentage',
      discountValue: Number(req.body.discountValue) || 10,
      minOrderAmount: Number(req.body.minOrderAmount) || 0,
      maxDiscountAmount: req.body.maxDiscountAmount != null ? Number(req.body.maxDiscountAmount) : null,
      usageLimit: req.body.usageLimit != null ? Number(req.body.usageLimit) : null,
      usedCount: 0,
      expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt).toISOString() : new Date(Date.now() + 90 * 86400000).toISOString(),
      isActive: req.body.isActive !== false,
      createdAt: now,
      updatedAt: now,
    };
    db.coupons.unshift(coupon);
    saveLocalDB();
    return res.status(201).json({ message: 'Coupon created successfully.', coupon });
  });

  router.put('/coupons/:id', protect, authorize('admin'), (req, res) => {
    const coupon = db.coupons.find((c) => c._id === req.params.id);
    if (!coupon) return res.status(404).json({ message: 'Coupon not found.' });
    Object.assign(coupon, req.body);
    if (req.body.code) coupon.code = String(req.body.code).toUpperCase().trim();
    coupon.updatedAt = new Date().toISOString();
    saveLocalDB();
    return res.json({ message: 'Coupon updated.', coupon });
  });

  router.delete('/coupons/:id', protect, authorize('admin'), (req, res) => {
    const idx = db.coupons.findIndex((c) => c._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: 'Coupon not found.' });
    db.coupons.splice(idx, 1);
    saveLocalDB();
    return res.json({ message: 'Coupon deleted.' });
  });

  // ==================== REVIEWS ====================
  router.get('/reviews/:productId', (req, res) => {
    const reviews = db.reviews
      .filter((r) => r.product === req.params.productId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ reviews });
  });

  router.post('/reviews/:productId', protect, (req, res) => {
    const { productId } = req.params;
    const { rating, title, comment } = req.body || {};
    const product = db.products.find((p) => p._id === productId);
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    if (!comment?.trim()) return res.status(400).json({ message: 'Please write a review comment.' });

    const hasPurchased = db.orders.some(
      (o) =>
        o.user === req.user._id &&
        o.orderStatus !== 'Cancelled' &&
        o.items.some((i) => i.product === productId)
    );
    const now = new Date().toISOString();
    let review = db.reviews.find((r) => r.product === productId && r.user === req.user._id);
    if (review) {
      review.rating = Math.max(1, Math.min(5, Number(rating) || 5));
      review.title = String(title || '').trim();
      review.comment = comment.trim();
      review.isVerifiedPurchase = hasPurchased;
      review.updatedAt = now;
    } else {
      review = {
        _id: newId(),
        product: productId,
        user: req.user._id,
        userName: req.user.name,
        rating: Math.max(1, Math.min(5, Number(rating) || 5)),
        title: String(title || '').trim(),
        comment: comment.trim(),
        isVerifiedPurchase: hasPurchased,
        createdAt: now,
        updatedAt: now,
      };
      db.reviews.unshift(review);
    }
    recalcProductRating(db, productId);
    saveLocalDB();
    const reviews = db.reviews
      .filter((r) => r.product === productId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.status(201).json({
      message: 'Thank you for your review!',
      review,
      reviews,
      rating: product.rating,
      numReviews: product.numReviews,
    });
  });

  // ==================== PAYMENTS ====================
  router.post('/payments/create-order', protect, (req, res, next) => {
    try {
      const { items, couponCode, method = 'RAZORPAY' } = req.body || {};
      const { totalAmount } = calculateLocalOrderPricing(db, items, couponCode);
      if (totalAmount <= 0) {
        return res.status(400).json({ message: 'Order total must be greater than zero.' });
      }
      const simulatedId = `order_sim_${crypto.randomBytes(8).toString('hex')}`;
      const now = new Date().toISOString();
      db.payments.push({
        _id: newId(),
        order: null,
        user: req.user._id,
        amount: totalAmount,
        currency: 'INR',
        method: ['UPI', 'CARD', 'RAZORPAY'].includes(method) ? method : 'RAZORPAY',
        status: 'Pending',
        mode: 'test',
        razorpayOrderId: simulatedId,
        razorpayPaymentId: '',
        transactionReference: simulatedId,
        paidAt: null,
        createdAt: now,
        updatedAt: now,
      });
      saveLocalDB();
      return res.json({
        mode: 'simulated_test',
        keyId: '',
        orderId: simulatedId,
        amount: Math.round(totalAmount * 100),
        currency: 'INR',
        serverAmount: totalAmount,
        message: 'Running in simulated test payment mode.',
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/payments/verify', protect, (req, res) => {
    const { razorpay_order_id } = req.body || {};
    const payment = db.payments.find(
      (p) => p.razorpayOrderId === razorpay_order_id && p.user === req.user._id
    );
    if (!payment) {
      return res.status(404).json({ verified: false, message: 'Payment order not found.' });
    }
    if (payment.order) {
      return res.status(409).json({ verified: false, message: 'Payment already used.' });
    }
    if (payment.status !== 'Captured') {
      const simPaymentId = `pay_sim_${crypto.randomBytes(8).toString('hex')}`;
      payment.status = 'Captured';
      payment.razorpayPaymentId = simPaymentId;
      payment.transactionReference = simPaymentId;
      payment.paidAt = new Date().toISOString();
      payment.updatedAt = payment.paidAt;
      saveLocalDB();
    }
    return res.json({
      verified: true,
      mode: 'simulated_test',
      paymentId: payment.razorpayPaymentId,
      orderId: payment.razorpayOrderId,
      amount: payment.amount,
    });
  });

  // ==================== ORDERS ====================
  router.post('/orders', protect, (req, res, next) => {
    try {
      const { items, shippingAddress, paymentMethod, couponCode, razorpayOrderId, razorpayPaymentId } =
        req.body || {};
      const {
        orderItems,
        originalSubtotal,
        productDiscount,
        appliedCoupon,
        couponDiscount,
        deliveryCharge,
        totalAmount,
      } = calculateLocalOrderPricing(db, items, couponCode);

      let verifiedPayment = null;
      if (paymentMethod !== 'COD') {
        verifiedPayment = db.payments.find(
          (p) =>
            p.razorpayOrderId === razorpayOrderId &&
            p.user === req.user._id &&
            !p.order &&
            p.status === 'Captured' &&
            p.amount === totalAmount &&
            (!razorpayPaymentId || p.razorpayPaymentId === razorpayPaymentId)
        );
        if (!verifiedPayment) {
          return res.status(400).json({
            message: 'Payment has not been verified for this order amount.',
          });
        }
      }

      for (const item of orderItems) {
        const prod = db.products.find((p) => p._id === item.product);
        prod.stock = Math.max(0, prod.stock - item.quantity);
        prod.soldCount = (prod.soldCount || 0) + item.quantity;
      }
      if (appliedCoupon) {
        appliedCoupon.usedCount = (appliedCoupon.usedCount || 0) + 1;
      }

      const now = new Date();
      const iso = now.toISOString();
      const estimatedDelivery = new Date(now.getTime() + 4 * 86400000).toISOString();
      const isOnlinePaid = Boolean(verifiedPayment);
      const orderIdObj = newId();

      let paymentDoc = verifiedPayment;
      if (!paymentDoc) {
        paymentDoc = {
          _id: newId(),
          order: orderIdObj,
          user: req.user._id,
          amount: totalAmount,
          currency: 'INR',
          method: 'COD',
          status: 'Pending',
          mode: 'test',
          razorpayOrderId: '',
          razorpayPaymentId: '',
          transactionReference: `COD-${generateOrderId()}`,
          paidAt: null,
          createdAt: iso,
          updatedAt: iso,
        };
        db.payments.push(paymentDoc);
      } else {
        paymentDoc.order = orderIdObj;
      }

      const order = {
        _id: orderIdObj,
        orderId: generateOrderId(),
        user: req.user._id,
        items: orderItems,
        shippingAddress,
        paymentMethod,
        paymentStatus: isOnlinePaid ? 'Paid' : 'Pending',
        paymentRef: paymentDoc._id,
        subtotal: originalSubtotal,
        productDiscount,
        couponCode: appliedCoupon ? appliedCoupon.code : '',
        couponDiscount,
        deliveryCharge,
        totalAmount,
        orderStatus: isOnlinePaid ? 'Confirmed' : 'Order Placed',
        statusHistory: [
          { status: 'Order Placed', note: 'Order received by STYLEHUB.', timestamp: iso },
          ...(isOnlinePaid
            ? [{ status: 'Confirmed', note: 'Payment verified by server.', timestamp: iso }]
            : []),
        ],
        cancellation: { requested: false, reason: '', cancelledAt: null },
        returnRequest: { requested: false, status: 'None', reason: '', requestedAt: null, resolvedAt: null },
        estimatedDelivery,
        createdAt: iso,
        updatedAt: iso,
      };
      db.orders.unshift(order);

      const cart = getOrCreateCart(req.user._id);
      cart.items = [];
      saveLocalDB();

      return res.status(201).json({
        message: 'Order placed successfully!',
        order: populateOrder(db, order),
      });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/orders/my', protect, (req, res) => {
    const orders = db.orders
      .filter((o) => o.user === req.user._id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((o) => populateOrder(db, o));
    res.json({ orders });
  });

  router.get('/orders/:id', protect, (req, res) => {
    const param = String(req.params.id || '');
    const order = db.orders.find(
      (o) => o._id === param || o.orderId.toUpperCase() === param.toUpperCase()
    );
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    if (order.user !== req.user._id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view this order.' });
    }
    return res.json({ order: populateOrder(db, order, true) });
  });

  router.put('/orders/:id/cancel', protect, (req, res) => {
    const order = db.orders.find((o) => o._id === req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    if (order.user !== req.user._id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to cancel this order.' });
    }
    if (!['Order Placed', 'Confirmed', 'Packed'].includes(order.orderStatus)) {
      return res.status(400).json({ message: `Orders in "${order.orderStatus}" status cannot be cancelled.` });
    }
    const reason = req.body?.reason?.trim() || 'Cancelled by customer';
    const now = new Date().toISOString();
    order.orderStatus = 'Cancelled';
    order.cancellation = { requested: true, reason, cancelledAt: now };
    order.statusHistory.push({ status: 'Cancelled', note: reason, timestamp: now });
    if (order.paymentStatus === 'Paid') {
      order.paymentStatus = 'Refunded';
      const pay = db.payments.find((p) => p._id === order.paymentRef);
      if (pay) pay.status = 'Refunded';
    }
    order.updatedAt = now;
    restoreLocalStock(db, order.items);
    saveLocalDB();
    return res.json({ message: 'Order cancelled successfully.', order });
  });

  router.put('/orders/:id/return', protect, (req, res) => {
    const order = db.orders.find((o) => o._id === req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    if (order.user !== req.user._id) return res.status(403).json({ message: 'Not authorized.' });
    if (order.orderStatus !== 'Delivered') {
      return res.status(400).json({ message: 'Returns can only be requested for delivered orders.' });
    }
    if (order.returnRequest?.requested) {
      return res.status(409).json({ message: 'A return has already been requested for this order.' });
    }
    order.returnRequest = {
      requested: true,
      status: 'Requested',
      reason: req.body?.reason?.trim() || 'Size or fit issue',
      requestedAt: new Date().toISOString(),
      resolvedAt: null,
    };
    saveLocalDB();
    return res.json({ message: 'Return request submitted for review.', order });
  });

  // ==================== CONTACT & NEWSLETTER ====================
  router.post('/contact/contact', (req, res) => {
    const { name, email, subject = '', message } = req.body || {};
    if (!name?.trim() || !email?.trim() || !message?.trim() || message.trim().length < 10) {
      return res.status(400).json({ message: 'Please provide your name, valid email, and a message (10+ characters).' });
    }
    const now = new Date().toISOString();
    db.contactMessages.unshift({
      _id: newId(),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      subject: String(subject).trim(),
      message: message.trim(),
      status: 'New',
      createdAt: now,
      updatedAt: now,
    });
    saveLocalDB();
    return res.status(201).json({
      message: 'Thank you for reaching out. Our concierge team will respond within 24 hours.',
    });
  });

  router.post('/contact/newsletter', (req, res) => {
    const email = String(req.body?.email || '').toLowerCase().trim();
    if (!email || !email.includes('@')) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (db.newsletterSubscriptions.some((s) => s.email === email)) {
      return res.json({ message: 'This email is already subscribed to the newsletter.' });
    }
    db.newsletterSubscriptions.unshift({
      _id: newId(),
      email,
      createdAt: new Date().toISOString(),
    });
    saveLocalDB();
    return res.status(201).json({
      message: 'Welcome to STYLEHUB! You are subscribed for exclusive drops and 10% off.',
    });
  });

  // ==================== ADMIN ====================
  router.get('/admin/stats', protect, authorize('admin'), (_req, res) => {
    const activeOrders = db.orders.filter((o) => o.orderStatus !== 'Cancelled');
    const totalSales = activeOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const statusMap = new Map();
    const monthMap = new Map();

    for (const o of db.orders) {
      statusMap.set(o.orderStatus, (statusMap.get(o.orderStatus) || 0) + 1);
    }
    for (const o of activeOrders) {
      const d = new Date(o.createdAt);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      const cur = monthMap.get(key) || { _id: { year: d.getFullYear(), month: d.getMonth() + 1 }, sales: 0, orders: 0 };
      cur.sales += o.totalAmount || 0;
      cur.orders += 1;
      monthMap.set(key, cur);
    }

    res.json({
      stats: {
        totalSales,
        totalOrders: db.orders.length,
        totalCustomers: db.users.filter((u) => u.role === 'customer').length,
        totalProducts: db.products.length,
        pendingReturns: db.orders.filter((o) => o.returnRequest?.status === 'Requested').length,
      },
      recentOrders: db.orders.slice(0, 8).map((o) => populateOrder(db, o, true)),
      statusBreakdown: Array.from(statusMap.entries()).map(([_id, count]) => ({ _id, count })),
      lowStockProducts: db.products
        .filter((p) => p.stock <= 10)
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 6)
        .map((p) => ({ _id: p._id, name: p.name, stock: p.stock, categoryName: p.categoryName, discountedPrice: p.discountedPrice })),
      monthlySales: Array.from(monthMap.values()).slice(-6),
    });
  });

  router.get('/admin/orders', protect, authorize('admin'), (req, res) => {
    let list = [...db.orders];
    if (req.query.status && ORDER_STATUSES.includes(req.query.status)) {
      list = list.filter((o) => o.orderStatus === req.query.status);
    }
    if (req.query.returnsOnly === 'true') {
      list = list.filter((o) => o.returnRequest?.requested);
    }
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ orders: list.map((o) => populateOrder(db, o, true)) });
  });

  router.put('/admin/orders/:id/status', protect, authorize('admin'), (req, res) => {
    const { orderStatus, note } = req.body || {};
    if (!ORDER_STATUSES.includes(orderStatus)) {
      return res.status(400).json({ message: 'Invalid order status.' });
    }
    const order = db.orders.find((o) => o._id === req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    if (order.orderStatus === 'Cancelled') {
      return orderStatus === 'Cancelled'
        ? res.json({ message: 'Order is already cancelled.', order })
        : res.status(400).json({ message: 'Cancelled orders cannot be reopened.' });
    }
    const now = new Date().toISOString();
    order.orderStatus = orderStatus;
    order.statusHistory.push({
      status: orderStatus,
      note: note?.trim() || `Order marked as ${orderStatus} by admin.`,
      timestamp: now,
    });
    if (orderStatus === 'Cancelled') {
      order.cancellation = { requested: true, reason: note?.trim() || 'Cancelled by administrator', cancelledAt: now };
      if (order.paymentStatus === 'Paid') order.paymentStatus = 'Refunded';
      restoreLocalStock(db, order.items);
    } else if (orderStatus === 'Delivered' && order.paymentMethod === 'COD') {
      order.paymentStatus = 'Paid';
      const pay = db.payments.find((p) => p._id === order.paymentRef);
      if (pay) {
        pay.status = 'Captured';
        pay.paidAt = now;
      }
    }
    order.updatedAt = now;
    saveLocalDB();
    return res.json({ message: `Order updated to ${orderStatus}.`, order });
  });

  router.put('/admin/orders/:id/return', protect, authorize('admin'), (req, res) => {
    const { status } = req.body || {};
    if (!['Approved', 'Rejected', 'Completed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid return decision.' });
    }
    const order = db.orders.find((o) => o._id === req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    order.returnRequest.status = status;
    order.returnRequest.resolvedAt = new Date().toISOString();
    if (status === 'Completed' && order.paymentStatus === 'Paid') {
      order.paymentStatus = 'Refunded';
      const pay = db.payments.find((p) => p._id === order.paymentRef);
      if (pay) pay.status = 'Refunded';
    }
    saveLocalDB();
    return res.json({ message: `Return request ${status.toLowerCase()}.`, order });
  });

  router.get('/admin/customers', protect, authorize('admin'), (_req, res) => {
    const customers = db.users
      .filter((u) => u.role === 'customer')
      .map((u) => {
        const userOrders = db.orders.filter((o) => o.user === u._id);
        const totalSpent = userOrders
          .filter((o) => o.orderStatus !== 'Cancelled')
          .reduce((s, o) => s + (o.totalAmount || 0), 0);
        return {
          ...formatUser(u),
          orderCount: userOrders.length,
          totalSpent,
          lastOrderDate: userOrders[0]?.createdAt || null,
        };
      });
    res.json({ customers });
  });

  router.get('/admin/customers/:id/orders', protect, authorize('admin'), (req, res) => {
    const orders = db.orders
      .filter((o) => o.user === req.params.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ orders });
  });

  router.put('/admin/discounts/bulk', protect, authorize('admin'), (req, res) => {
    const { gender, categorySlug, discountPercent } = req.body || {};
    const pct = Math.max(0, Math.min(80, Number(discountPercent) || 0));
    let updatedCount = 0;
    for (const product of db.products) {
      if (gender && gender !== 'all' && product.gender !== gender) continue;
      if (categorySlug && categorySlug !== 'all' && product.categorySlug !== categorySlug) continue;
      product.discountedPrice = Math.round(product.originalPrice * (1 - pct / 100));
      product.discountPercent = pct;
      product.isOnSale = pct >= 15;
      product.updatedAt = new Date().toISOString();
      updatedCount += 1;
    }
    saveLocalDB();
    res.json({ message: `Applied ${pct}% discount to ${updatedCount} product(s).`, updatedCount });
  });

  router.get('/admin/contact-messages', protect, authorize('admin'), (_req, res) => {
    res.json({ messages: db.contactMessages });
  });

  router.put('/admin/contact-messages/:id/status', protect, authorize('admin'), (req, res) => {
    const allowed = ['New', 'In Progress', 'Resolved'];
    if (!allowed.includes(req.body?.status)) {
      return res.status(400).json({ message: 'Invalid message status.' });
    }
    const msg = db.contactMessages.find((m) => m._id === req.params.id);
    if (!msg) return res.status(404).json({ message: 'Contact message not found.' });
    msg.status = req.body.status;
    msg.updatedAt = new Date().toISOString();
    saveLocalDB();
    return res.json({ message: 'Contact message status updated.', contactMessage: msg });
  });

  router.get('/admin/newsletter-subscribers', protect, authorize('admin'), (_req, res) => {
    res.json({ subscribers: db.newsletterSubscriptions });
  });

  return router;
};
