import express from 'express';
import { body } from 'express-validator';
import { getProductReviews, createOrUpdateReview } from '../controllers/reviewController.js';
import { protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';

const router = express.Router();

router.get('/:productId', getProductReviews);
router.post(
  '/:productId',
  protect,
  [
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5.'),
    body('comment').trim().isLength({ min: 5 }).withMessage('Please write at least 5 characters.'),
  ],
  handleValidation,
  createOrUpdateReview
);

export default router;
