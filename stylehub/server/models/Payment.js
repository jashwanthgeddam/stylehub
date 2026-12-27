import mongoose from 'mongoose';

/**
 * Payment record schema.
 * SECURITY: Never stores card numbers, CVVs, PINs, or sensitive payment credentials.
 * Only gateway references, method metadata, and non-sensitive masked descriptors.
 */
const paymentSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    method: {
      type: String,
      enum: ['COD', 'UPI', 'CARD', 'RAZORPAY'],
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Captured', 'Failed', 'Refunded'],
      default: 'Pending',
    },
    mode: {
      type: String,
      enum: ['test', 'live'],
      default: 'test',
    },
    razorpayOrderId: { type: String, default: '' },
    razorpayPaymentId: { type: String, default: '' },
    razorpaySignature: { type: String, default: '' },
    transactionReference: { type: String, default: '' },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

paymentSchema.index({ order: 1 });
paymentSchema.index({ user: 1, createdAt: -1 });
paymentSchema.index(
  { razorpayOrderId: 1 },
  {
    unique: true,
    partialFilterExpression: { razorpayOrderId: { $gt: '' } },
  }
);

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
