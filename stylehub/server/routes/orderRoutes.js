import express from 'express';
import { body } from 'express-validator';
import {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  requestReturn,
} from '../controllers/orderController.js';
import { protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';

const router = express.Router();

router.use(protect);

router.post(
  '/',
  [
    body('items').isArray({ min: 1 }).withMessage('Order must include at least one item.'),
    body('shippingAddress.fullName').trim().notEmpty().withMessage('Customer name is required.'),
    body('shippingAddress.email').isEmail().withMessage('Valid email is required.'),
    body('shippingAddress.phone')
      .matches(/^[6-9]\d{9}$|^\+?\d{10,13}$/)
      .withMessage('Valid phone number is required.'),
    body('shippingAddress.addressLine').trim().notEmpty().withMessage('Address is required.'),
    body('shippingAddress.city').trim().notEmpty().withMessage('City is required.'),
    body('shippingAddress.state').trim().notEmpty().withMessage('State is required.'),
    body('shippingAddress.pinCode')
      .matches(/^\d{6}$/)
      .withMessage('Valid 6-digit PIN code is required.'),
    body('paymentMethod')
      .isIn(['COD', 'UPI', 'CARD', 'RAZORPAY'])
      .withMessage('Select a valid payment method.'),
  ],
  handleValidation,
  createOrder
);

router.get('/my', getMyOrders);
router.get('/:id', getOrderById);
router.put('/:id/cancel', cancelOrder);
router.put('/:id/return', requestReturn);

export default router;
