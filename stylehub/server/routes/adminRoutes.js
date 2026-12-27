import express from 'express';
import {
  getDashboardStats,
  getAllOrders,
  updateOrderStatus,
  updateReturnStatus,
  getCustomers,
  getCustomerOrders,
  applyBulkDiscount,
} from '../controllers/adminController.js';
import {
  getContactMessages,
  getNewsletterSubscribers,
  updateContactMessageStatus,
} from '../controllers/contactController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/stats', getDashboardStats);
router.get('/orders', getAllOrders);
router.put('/orders/:id/status', updateOrderStatus);
router.put('/orders/:id/return', updateReturnStatus);
router.get('/customers', getCustomers);
router.get('/customers/:id/orders', getCustomerOrders);
router.put('/discounts/bulk', applyBulkDiscount);
router.get('/contact-messages', getContactMessages);
router.put('/contact-messages/:id/status', updateContactMessageStatus);
router.get('/newsletter-subscribers', getNewsletterSubscribers);

export default router;
