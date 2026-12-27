import Wishlist from '../models/Wishlist.js';
import Product from '../models/Product.js';

const getPopulatedWishlist = async (userId) => {
  let wishlist = await Wishlist.findOne({ user: userId }).populate(
    'products',
    'name slug images originalPrice discountedPrice discountPercent rating numReviews sizes colors stock brand categoryName gender'
  );
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, products: [] });
  }
  const valid = wishlist.products.filter((p) => p !== null);
  if (valid.length !== wishlist.products.length) {
    wishlist.products = valid.map((p) => p._id);
    await wishlist.save();
  }
  return valid;
};

// @desc    Get user's wishlist
// @route   GET /api/wishlist
// @access  Private
export const getWishlist = async (req, res, next) => {
  try {
    const products = await getPopulatedWishlist(req.user._id);
    res.json({ products });
  } catch (err) {
    next(err);
  }
};

// @desc    Toggle product in wishlist
// @route   POST /api/wishlist/toggle
// @access  Private
export const toggleWishlist = async (req, res, next) => {
  try {
    const { productId } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    let wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) {
      wishlist = new Wishlist({ user: req.user._id, products: [] });
    }

    const exists = wishlist.products.some((id) => id.toString() === productId);
    if (exists) {
      wishlist.products = wishlist.products.filter((id) => id.toString() !== productId);
    } else {
      wishlist.products.push(productId);
    }

    await wishlist.save();
    const products = await getPopulatedWishlist(req.user._id);
    res.json({
      added: !exists,
      message: exists ? 'Removed from wishlist.' : 'Saved to wishlist.',
      products,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Remove product from wishlist
// @route   DELETE /api/wishlist/:productId
// @access  Private
export const removeFromWishlist = async (req, res, next) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user._id });
    if (wishlist) {
      wishlist.products = wishlist.products.filter(
        (id) => id.toString() !== req.params.productId
      );
      await wishlist.save();
    }
    const products = await getPopulatedWishlist(req.user._id);
    res.json({ message: 'Removed from wishlist.', products });
  } catch (err) {
    next(err);
  }
};

// @desc    Sync guest wishlist IDs on login
// @route   POST /api/wishlist/sync
// @access  Private
export const syncWishlist = async (req, res, next) => {
  try {
    const { productIds = [] } = req.body;
    let wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) wishlist = new Wishlist({ user: req.user._id, products: [] });

    const currentSet = new Set(wishlist.products.map((id) => id.toString()));
    for (const id of productIds) {
      if (/^[0-9a-fA-F]{24}$/.test(id) && !currentSet.has(id)) {
        const exists = await Product.exists({ _id: id });
        if (exists) {
          wishlist.products.push(id);
          currentSet.add(id);
        }
      }
    }

    await wishlist.save();
    const products = await getPopulatedWishlist(req.user._id);
    res.json({ products });
  } catch (err) {
    next(err);
  }
};
