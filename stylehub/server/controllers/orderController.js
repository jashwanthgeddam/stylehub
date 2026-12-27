import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';
import Coupon from '../models/Coupon.js';
import Payment from '../models/Payment.js';
import { generateOrderId } from '../utils/orderId.js';
import { calculateOrderPricing, restoreProductsStock } from '../utils/pricing.js';

// @desc    Create new order with atomic stock reservation & server-verified payment
// @route   POST /api/orders
// @access  Private
export const createOrder = async (req, res, next) => {
  const reservedItems = [];
  let reservedCouponId = null;
  let claimedPaymentId = null;

  const rollbackReservations = async () => {
    if (reservedItems.length > 0) {
      await restoreProductsStock(reservedItems);
    }
    if (reservedCouponId) {
      await Coupon.findByIdAndUpdate(reservedCouponId, [
        { $set: { usedCount: { $max: [0, { $subtract: ['$usedCount', 1] }] } } },
      ]);
    }
    if (claimedPaymentId) {
      await Payment.findByIdAndUpdate(claimedPaymentId, { $set: { order: null } });
    }
  };

  try {
    // SECURITY: Never trust paymentVerified, prices, totals, or signatures from client body.
    const { items, shippingAddress, paymentMethod, couponCode, razorpayOrderId, razorpayPaymentId } =
      req.body;

    // 1. Authoritative server-side pricing calculation
    const {
      orderItems,
      originalSubtotal,
      productDiscount,
      appliedCoupon,
      couponDiscount,
      deliveryCharge,
      totalAmount,
    } = await calculateOrderPricing(items, couponCode);

    const newOrderObjectId = new mongoose.Types.ObjectId();

    // 2. For online payments, atomically claim a server-verified Captured Payment record
    //    matching this exact user and exact server-calculated totalAmount.
    let verifiedPayment = null;
    if (paymentMethod !== 'COD') {
      if (!razorpayOrderId || typeof razorpayOrderId !== 'string') {
        return res.status(400).json({
          message: 'A verified online payment reference is required.',
        });
      }

      const claimFilter = {
        razorpayOrderId,
        user: req.user._id,
        order: null,
        status: 'Captured',
        amount: totalAmount,
      };
      if (razorpayPaymentId && typeof razorpayPaymentId === 'string') {
        claimFilter.razorpayPaymentId = razorpayPaymentId;
      }

      verifiedPayment = await Payment.findOneAndUpdate(
        claimFilter,
        { $set: { order: newOrderObjectId } },
        { new: true }
      );

      if (!verifiedPayment) {
        return res.status(400).json({
          message:
            'Payment has not been verified for this order amount or has already been used.',
        });
      }
      claimedPaymentId = verifiedPayment._id;
    }

    // 3. Atomically decrement stock & increment soldCount for every item (prevents overselling)
    for (const item of orderItems) {
      const updated = await Product.findOneAndUpdate(
        {
          _id: item.product,
          isActive: true,
          stock: { $gte: item.quantity },
        },
        {
          $inc: { stock: -item.quantity, soldCount: item.quantity },
        },
        { new: true }
      );

      if (!updated) {
        await rollbackReservations();
        return res.status(409).json({
          message: `Insufficient stock for ${item.name}. Please update your bag and try again.`,
        });
      }

      reservedItems.push({ product: item.product, quantity: item.quantity });
    }

    // 4. Atomically reserve coupon usage if applicable
    if (appliedCoupon) {
      const reservedCoupon = await Coupon.findOneAndUpdate(
        {
          _id: appliedCoupon._id,
          isActive: true,
          expiresAt: { $gt: new Date() },
          $or: [
            { usageLimit: null },
            { $expr: { $lt: ['$usedCount', '$usageLimit'] } },
          ],
        },
        { $inc: { usedCount: 1 } },
        { new: true }
      );

      if (!reservedCoupon) {
        await rollbackReservations();
        return res.status(400).json({
          message: 'This coupon has expired or reached its usage limit.',
        });
      }
      reservedCouponId = reservedCoupon._id;
    }

    // 5. Persist Order
    const estimatedDelivery = new Date();
    estimatedDelivery.setDate(estimatedDelivery.getDate() + 4);
    const isOnlinePaid = Boolean(verifiedPayment);

    const order = await Order.create({
      _id: newOrderObjectId,
      orderId: generateOrderId(),
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      paymentMethod,
      paymentStatus: isOnlinePaid ? 'Paid' : 'Pending',
      subtotal: originalSubtotal,
      productDiscount,
      couponCode: appliedCoupon ? appliedCoupon.code : '',
      couponDiscount,
      deliveryCharge,
      totalAmount,
      orderStatus: isOnlinePaid ? 'Confirmed' : 'Order Placed',
      statusHistory: [
        {
          status: 'Order Placed',
          note: 'Order received by STYLEHUB.',
        },
        ...(isOnlinePaid
          ? [{ status: 'Confirmed', note: 'Payment verified by server.' }]
          : []),
      ],
      estimatedDelivery,
    });

    // For COD, create the linked Pending Payment record
    let paymentDoc = verifiedPayment;
    if (!paymentDoc) {
      paymentDoc = await Payment.create({
        order: order._id,
        user: req.user._id,
        amount: totalAmount,
        currency: 'INR',
        method: 'COD',
        status: 'Pending',
        mode: 'test',
        transactionReference: `COD-${order.orderId}`,
      });
    }

    order.paymentRef = paymentDoc._id;
    await order.save();

    // Clear user's cart
    await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });

    return res.status(201).json({
      message: 'Order placed successfully!',
      order,
    });
  } catch (err) {
    await rollbackReservations();
    return next(err);
  }
};

// @desc    Get current user's orders
// @route   GET /api/orders/my
// @access  Private
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate('paymentRef', 'method status transactionReference mode paidAt');
    res.json({ orders });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single order by Mongo ID or orderId
// @route   GET /api/orders/:id
// @access  Private (owner or admin)
export const getOrderById = async (req, res, next) => {
  try {
    const param = req.params.id;
    let order = null;
    if (/^[0-9a-fA-F]{24}$/.test(param)) {
      order = await Order.findById(param)
        .populate('user', 'name email phone')
        .populate('paymentRef', 'method status transactionReference razorpayPaymentId mode paidAt');
    }
    if (!order) {
      order = await Order.findOne({ orderId: param.toUpperCase() })
        .populate('user', 'name email phone')
        .populate('paymentRef', 'method status transactionReference razorpayPaymentId mode paidAt');
    }

    if (!order) return res.status(404).json({ message: 'Order not found.' });

    const ownerId = order.user?._id?.toString() || order.user?.toString();
    if (ownerId !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view this order.' });
    }

    res.json({ order });
  } catch (err) {
    next(err);
  }
};

// @desc    Cancel order atomically (Customer or Admin)
// @route   PUT /api/orders/:id/cancel
// @access  Private
export const cancelOrder = async (req, res, next) => {
  try {
    const existing = await Order.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Order not found.' });

    if (existing.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to cancel this order.' });
    }

    const reason = req.body.reason?.trim() || 'Cancelled by customer';

    // Atomic state transition prevents double-restocking on concurrent cancel requests
    const cancelledOrder = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        orderStatus: { $in: ['Order Placed', 'Confirmed', 'Packed'] },
      },
      {
        $set: {
          orderStatus: 'Cancelled',
          cancellation: {
            requested: true,
            reason,
            cancelledAt: new Date(),
          },
          ...(existing.paymentStatus === 'Paid' ? { paymentStatus: 'Refunded' } : {}),
        },
        $push: {
          statusHistory: { status: 'Cancelled', note: reason },
        },
      },
      { new: true }
    );

    if (!cancelledOrder) {
      return res.status(400).json({
        message: `Orders in "${existing.orderStatus}" status cannot be cancelled.`,
      });
    }

    if (existing.paymentStatus === 'Paid' && cancelledOrder.paymentRef) {
      await Payment.findByIdAndUpdate(cancelledOrder.paymentRef, { status: 'Refunded' });
    }

    await restoreProductsStock(cancelledOrder.items);

    res.json({ message: 'Order cancelled successfully.', order: cancelledOrder });
  } catch (err) {
    next(err);
  }
};

// @desc    Request return on delivered order
// @route   PUT /api/orders/:id/return
// @access  Private
export const requestReturn = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized.' });
    }
    if (order.orderStatus !== 'Delivered') {
      return res
        .status(400)
        .json({ message: 'Returns can only be requested for delivered orders.' });
    }
    if (order.returnRequest?.requested) {
      return res.status(409).json({ message: 'A return has already been requested for this order.' });
    }

    order.returnRequest = {
      requested: true,
      status: 'Requested',
      reason: req.body.reason?.trim() || 'Size or fit issue',
      requestedAt: new Date(),
    };
    await order.save();

    res.json({ message: 'Return request submitted for review.', order });
  } catch (err) {
    next(err);
  }
};
