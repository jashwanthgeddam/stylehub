import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';
import { calculateDeliveryCharge } from './orderId.js';

/**
 * Computes authoritative order items and totals strictly from MongoDB documents.
 * Shared by payment creation and order placement so client-supplied amounts are never trusted.
 */
export const calculateOrderPricing = async (items, couponCode) => {
  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error('Your order has no items.');
    err.statusCode = 400;
    throw err;
  }

  let originalSubtotal = 0;
  let discountedSubtotal = 0;
  const orderItems = [];

  for (const item of items) {
    if (!item?.productId || !/^[0-9a-fA-F]{24}$/.test(String(item.productId))) {
      const err = new Error('One or more product identifiers are invalid.');
      err.statusCode = 400;
      throw err;
    }

    const product = await Product.findOne({ _id: item.productId, isActive: true });
    if (!product) {
      const err = new Error('One or more products are unavailable.');
      err.statusCode = 404;
      throw err;
    }

    const qty = Math.max(1, Math.min(20, Math.floor(Number(item.quantity) || 1)));
    if (product.stock < qty) {
      const err = new Error(
        `Insufficient stock for ${product.name}. Only ${product.stock} left.`
      );
      err.statusCode = 400;
      throw err;
    }

    originalSubtotal += product.originalPrice * qty;
    discountedSubtotal += product.discountedPrice * qty;

    orderItems.push({
      product: product._id,
      name: product.name,
      slug: product.slug,
      image: product.images[0] || '',
      size: item.size || product.sizes[0] || 'M',
      color: item.color || product.colors[0]?.name || 'Black',
      quantity: qty,
      originalPrice: product.originalPrice,
      price: product.discountedPrice,
    });
  }

  const productDiscount = Math.max(0, originalSubtotal - discountedSubtotal);

  let appliedCoupon = null;
  let couponDiscount = 0;
  if (couponCode && couponCode.trim()) {
    const coupon = await Coupon.findOne({ code: couponCode.trim().toUpperCase() });
    if (!coupon) {
      const err = new Error('Invalid coupon code.');
      err.statusCode = 400;
      throw err;
    }
    const calc = coupon.computeDiscount(discountedSubtotal);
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

export const restoreProductsStock = async (items) => {
  for (const item of items) {
    const productId = item.product || item.productId;
    const qty = Number(item.quantity) || 0;
    if (!productId || qty <= 0) continue;
    await Product.findByIdAndUpdate(productId, [
      {
        $set: {
          stock: { $add: ['$stock', qty] },
          soldCount: { $max: [0, { $subtract: ['$soldCount', qty] }] },
        },
      },
    ]);
  }
};
