import Coupon from '../models/Coupon.js';

// @desc    List active public coupons (for offers/cart display)
// @route   GET /api/coupons/active
// @access  Public
export const getActiveCoupons = async (_req, res, next) => {
  try {
    const coupons = await Coupon.find({
      isActive: true,
      expiresAt: { $gt: new Date() },
    })
      .select('code description discountType discountValue minOrderAmount maxDiscountAmount expiresAt')
      .sort({ discountValue: -1 });
    res.json({ coupons });
  } catch (err) {
    next(err);
  }
};

// @desc    Validate & preview coupon discount
// @route   POST /api/coupons/apply
// @access  Public
export const applyCoupon = async (req, res, next) => {
  try {
    const { code, subtotal } = req.body;
    if (!code || !code.trim()) {
      return res.status(400).json({ message: 'Please enter a coupon code.' });
    }

    const coupon = await Coupon.findOne({ code: code.trim().toUpperCase() });
    if (!coupon) {
      return res.status(404).json({ message: 'Invalid coupon code.' });
    }

    const result = coupon.computeDiscount(Number(subtotal) || 0);
    if (!result.valid) {
      return res.status(400).json({ message: result.message });
    }

    res.json({
      valid: true,
      code: coupon.code,
      discount: result.discount,
      description: coupon.description,
      message: `Coupon ${coupon.code} applied! You saved ₹${result.discount}.`,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all coupons (Admin)
// @route   GET /api/coupons
// @access  Admin
export const getAllCoupons = async (_req, res, next) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ coupons });
  } catch (err) {
    next(err);
  }
};

// @desc    Create coupon (Admin)
// @route   POST /api/coupons
// @access  Admin
export const createCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.create({
      ...req.body,
      code: req.body.code.toUpperCase().trim(),
    });
    res.status(201).json({ message: 'Coupon created successfully.', coupon });
  } catch (err) {
    next(err);
  }
};

// @desc    Update coupon (Admin)
// @route   PUT /api/coupons/:id
// @access  Admin
export const updateCoupon = async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (updates.code) updates.code = updates.code.toUpperCase().trim();
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!coupon) return res.status(404).json({ message: 'Coupon not found.' });
    res.json({ message: 'Coupon updated.', coupon });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete coupon (Admin)
// @route   DELETE /api/coupons/:id
// @access  Admin
export const deleteCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) return res.status(404).json({ message: 'Coupon not found.' });
    res.json({ message: 'Coupon deleted.' });
  } catch (err) {
    next(err);
  }
};
