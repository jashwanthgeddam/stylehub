import Review from '../models/Review.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';

// @desc    Get reviews for a product
// @route   GET /api/reviews/:productId
// @access  Public
export const getProductReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ product: req.params.productId }).sort({
      createdAt: -1,
    });
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
};

// @desc    Create or update review for a product
// @route   POST /api/reviews/:productId
// @access  Private
export const createOrUpdateReview = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { rating, title, comment } = req.body;

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    const hasPurchased = await Order.exists({
      user: req.user._id,
      'items.product': productId,
      orderStatus: { $ne: 'Cancelled' },
    });

    let review = await Review.findOne({ product: productId, user: req.user._id });
    if (review) {
      review.rating = Number(rating);
      review.title = title?.trim() || '';
      review.comment = comment.trim();
      review.isVerifiedPurchase = Boolean(hasPurchased);
      await review.save();
    } else {
      review = await Review.create({
        product: productId,
        user: req.user._id,
        userName: req.user.name,
        rating: Number(rating),
        title: title?.trim() || '',
        comment: comment.trim(),
        isVerifiedPurchase: Boolean(hasPurchased),
      });
    }

    const updatedProduct = await Product.findById(productId).select('rating numReviews');
    const reviews = await Review.find({ product: productId }).sort({ createdAt: -1 });

    res.status(201).json({
      message: 'Thank you for your review!',
      review,
      reviews,
      rating: updatedProduct.rating,
      numReviews: updatedProduct.numReviews,
    });
  } catch (err) {
    next(err);
  }
};
