import express from 'express';
import {
  getWishlist,
  toggleWishlist,
  removeFromWishlist,
  syncWishlist,
} from '../controllers/wishlistController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/', getWishlist);
router.post('/toggle', toggleWishlist);
router.post('/sync', syncWishlist);
router.delete('/:productId', removeFromWishlist);

export default router;
