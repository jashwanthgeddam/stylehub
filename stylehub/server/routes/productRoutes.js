import express from 'express';
import { body } from 'express-validator';
import {
  getProducts,
  getSearchSuggestions,
  getProductByIdOrSlug,
  checkPincode,
  uploadProductImages,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js';
import { protect, authorize, optionalAuth } from '../middleware/auth.js';
import { uploadMultipleImages } from '../middleware/upload.js';
import { handleValidation } from '../middleware/validate.js';

const router = express.Router();

router.get('/', optionalAuth, getProducts);
router.get('/suggestions', getSearchSuggestions);
router.get('/check-pincode/:pin', checkPincode);
router.post('/upload', protect, authorize('admin'), uploadMultipleImages, uploadProductImages);

router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Product name is required.'),
    body('description').trim().notEmpty().withMessage('Description is required.'),
    body('gender').isIn(['men', 'women', 'kids']).withMessage('Invalid gender category.'),
    body('categorySlug').trim().notEmpty().withMessage('Category is required.'),
    body('originalPrice').isFloat({ min: 1 }).withMessage('Original price must be positive.'),
    body('images').isArray({ min: 1 }).withMessage('At least one product image is required.'),
  ],
  handleValidation,
  createProduct
);

router.put('/:id', protect, authorize('admin'), updateProduct);
router.delete('/:id', protect, authorize('admin'), deleteProduct);
router.get('/:idOrSlug', getProductByIdOrSlug);

export default router;
