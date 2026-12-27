import express from 'express';
import { body } from 'express-validator';
import {
  getActiveCoupons,
  applyCoupon,
  getAllCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} from '../controllers/couponController.js';
import { protect, authorize } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';

const router = express.Router();

router.get('/active', getActiveCoupons);
router.post('/apply', applyCoupon);

router.get('/', protect, authorize('admin'), getAllCoupons);
router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('code').trim().isLength({ min: 3 }).withMessage('Coupon code must be at least 3 chars.'),
    body('discountType').isIn(['percentage', 'fixed']).withMessage('Invalid discount type.'),
    body('discountValue').isFloat({ min: 1 }).withMessage('Discount value must be positive.'),
    body('expiresAt').isISO8601().withMessage('Valid expiry date is required.'),
  ],
  handleValidation,
  createCoupon
);
router.put('/:id', protect, authorize('admin'), updateCoupon);
router.delete('/:id', protect, authorize('admin'), deleteCoupon);

export default router;
