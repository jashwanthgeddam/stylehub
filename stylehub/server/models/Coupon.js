import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Coupon code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    discountType: {
      type: String,
      enum: ['percentage', 'fixed'],
      required: true,
      default: 'percentage',
    },
    discountValue: {
      type: Number,
      required: [true, 'Discount value is required'],
      min: [1, 'Discount must be greater than 0'],
    },
    minOrderAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxDiscountAmount: {
      type: Number,
      default: null,
    },
    usageLimit: {
      type: Number,
      default: null,
    },
    usedCount: {
      type: Number,
      default: 0,
    },
    expiresAt: {
      type: Date,
      required: [true, 'Expiry date is required'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

couponSchema.methods.computeDiscount = function (subtotal) {
  if (!this.isActive) return { valid: false, message: 'This coupon is inactive.' };
  if (new Date(this.expiresAt) < new Date()) {
    return { valid: false, message: 'This coupon has expired.' };
  }
  if (this.usageLimit && this.usedCount >= this.usageLimit) {
    return { valid: false, message: 'This coupon has reached its usage limit.' };
  }
  if (subtotal < this.minOrderAmount) {
    return {
      valid: false,
      message: `Minimum order of ₹${this.minOrderAmount} required for ${this.code}.`,
    };
  }

  let discount =
    this.discountType === 'percentage'
      ? Math.round((subtotal * this.discountValue) / 100)
      : Math.round(this.discountValue);

  if (this.maxDiscountAmount && discount > this.maxDiscountAmount) {
    discount = this.maxDiscountAmount;
  }
  if (discount > subtotal) discount = subtotal;

  return { valid: true, discount };
};

const Coupon = mongoose.model('Coupon', couponSchema);
export default Coupon;
