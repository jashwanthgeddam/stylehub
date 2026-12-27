import crypto from 'crypto';
import Payment from '../models/Payment.js';
import { getRazorpayInstance, isRazorpayConfigured } from '../config/razorpay.js';
import { calculateOrderPricing } from '../utils/pricing.js';

const VALID_ONLINE_METHODS = ['UPI', 'CARD', 'RAZORPAY'];

const safeSignatureMatch = (expectedHex, receivedHex) => {
  if (typeof expectedHex !== 'string' || typeof receivedHex !== 'string') return false;
  const a = Buffer.from(expectedHex, 'utf8');
  const b = Buffer.from(receivedHex, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

// @desc    Create server-validated Razorpay order (or dev-only simulated test order)
// @route   POST /api/payments/create-order
// @access  Private
export const createPaymentOrder = async (req, res, next) => {
  try {
    const { items, couponCode, method = 'RAZORPAY' } = req.body;
    const normalizedMethod = VALID_ONLINE_METHODS.includes(method) ? method : 'RAZORPAY';

    // Always compute the authoritative amount on the server from DB prices & coupons
    const { totalAmount } = await calculateOrderPricing(items, couponCode);
    if (totalAmount <= 0) {
      return res.status(400).json({ message: 'Order total must be greater than zero.' });
    }

    const rzp = getRazorpayInstance();
    if (rzp && isRazorpayConfigured()) {
      const rzpOrder = await rzp.orders.create({
        amount: Math.round(totalAmount * 100), // paise
        currency: 'INR',
        receipt: `rcpt_${Date.now()}`,
        notes: { userId: req.user._id.toString() },
      });

      await Payment.create({
        order: null,
        user: req.user._id,
        amount: totalAmount,
        currency: 'INR',
        method: normalizedMethod,
        status: 'Pending',
        mode: 'test',
        razorpayOrderId: rzpOrder.id,
        transactionReference: rzpOrder.id,
      });

      return res.json({
        mode: 'razorpay_test',
        keyId: process.env.RAZORPAY_KEY_ID,
        orderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        serverAmount: totalAmount,
      });
    }

    // Never allow simulated payments in production
    if (process.env.NODE_ENV === 'production') {
      return res.status(503).json({
        message: 'Online payment gateway is not configured on the server.',
      });
    }

    // Server-issued simulated test-mode payment record (non-production only)
    const simulatedId = `order_sim_${crypto.randomBytes(8).toString('hex')}`;
    await Payment.create({
      order: null,
      user: req.user._id,
      amount: totalAmount,
      currency: 'INR',
      method: normalizedMethod,
      status: 'Pending',
      mode: 'test',
      razorpayOrderId: simulatedId,
      transactionReference: simulatedId,
    });

    return res.json({
      mode: 'simulated_test',
      keyId: '',
      orderId: simulatedId,
      amount: Math.round(totalAmount * 100),
      currency: 'INR',
      serverAmount: totalAmount,
      message:
        'Running in development simulated test payment mode. Add Razorpay test keys to server/.env for live sandbox checkout.',
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Verify payment strictly against server-stored Payment record & Razorpay HMAC
// @route   POST /api/payments/verify
// @access  Private
export const verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || typeof razorpay_order_id !== 'string') {
      return res.status(400).json({ verified: false, message: 'Missing payment order ID.' });
    }

    // Look up the authoritative server-created payment record belonging to this user
    const payment = await Payment.findOne({
      razorpayOrderId: razorpay_order_id,
      user: req.user._id,
    });

    if (!payment) {
      return res.status(404).json({
        verified: false,
        message: 'Payment order not found for this account.',
      });
    }

    if (payment.order) {
      return res.status(409).json({
        verified: false,
        message: 'This payment has already been used for another order.',
      });
    }

    if (payment.status === 'Captured') {
      return res.json({
        verified: true,
        mode: isRazorpayConfigured() ? 'razorpay_test' : 'simulated_test',
        paymentId: payment.razorpayPaymentId,
        orderId: payment.razorpayOrderId,
        amount: payment.amount,
      });
    }

    if (isRazorpayConfigured()) {
      if (!razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({
          verified: false,
          message: 'Incomplete payment verification data.',
        });
      }

      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (!safeSignatureMatch(expectedSignature, razorpay_signature)) {
        payment.status = 'Failed';
        await payment.save();
        return res.status(400).json({
          verified: false,
          message: 'Payment signature verification failed.',
        });
      }

      payment.status = 'Captured';
      payment.razorpayPaymentId = razorpay_payment_id;
      payment.razorpaySignature = razorpay_signature;
      payment.transactionReference = razorpay_payment_id;
      payment.paidAt = new Date();
      await payment.save();

      return res.json({
        verified: true,
        mode: 'razorpay_test',
        paymentId: payment.razorpayPaymentId,
        orderId: payment.razorpayOrderId,
        amount: payment.amount,
      });
    }

    // Non-production simulated test flow: only valid for server-issued order_sim_* records
    if (process.env.NODE_ENV === 'production') {
      return res.status(503).json({
        verified: false,
        message: 'Online payment verification is unavailable in production without gateway keys.',
      });
    }

    if (payment.mode !== 'test' || !payment.razorpayOrderId.startsWith('order_sim_')) {
      return res.status(400).json({
        verified: false,
        message: 'Invalid test payment reference.',
      });
    }

    const simPaymentId = `pay_sim_${crypto.randomBytes(8).toString('hex')}`;
    payment.status = 'Captured';
    payment.razorpayPaymentId = simPaymentId;
    payment.transactionReference = simPaymentId;
    payment.paidAt = new Date();
    await payment.save();

    return res.json({
      verified: true,
      mode: 'simulated_test',
      paymentId: simPaymentId,
      orderId: payment.razorpayOrderId,
      amount: payment.amount,
    });
  } catch (err) {
    next(err);
  }
};
