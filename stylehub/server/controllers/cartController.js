import Cart from '../models/Cart.js';
import Product from '../models/Product.js';

const getPopulatedCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId }).populate(
    'items.product',
    'name slug images originalPrice discountedPrice discountPercent sizes colors stock brand categoryName gender'
  );
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  // Filter out any deleted product references
  const validItems = cart.items.filter((item) => item.product !== null);
  if (validItems.length !== cart.items.length) {
    cart.items = validItems;
    await cart.save();
  }
  return cart;
};

// @desc    Get user's cart
// @route   GET /api/cart
// @access  Private
export const getCart = async (req, res, next) => {
  try {
    const cart = await getPopulatedCart(req.user._id);
    res.json({ items: cart.items });
  } catch (err) {
    next(err);
  }
};

// @desc    Add item to cart
// @route   POST /api/cart
// @access  Private
export const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1, size, color } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    const selectedSize = size || product.sizes[0] || 'M';
    const selectedColor = color || product.colors[0]?.name || 'Black';
    const qty = Math.max(1, Math.min(20, Number(quantity) || 1));

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    const idx = cart.items.findIndex(
      (i) =>
        i.product.toString() === productId &&
        i.size === selectedSize &&
        i.color === selectedColor
    );

    if (idx > -1) {
      cart.items[idx].quantity = Math.min(20, cart.items[idx].quantity + qty);
    } else {
      cart.items.push({
        product: productId,
        quantity: qty,
        size: selectedSize,
        color: selectedColor,
      });
    }

    await cart.save();
    const updated = await getPopulatedCart(req.user._id);
    res.status(201).json({ message: 'Added to bag.', items: updated.items });
  } catch (err) {
    next(err);
  }
};

// @desc    Update cart item quantity, size, or color
// @route   PUT /api/cart/:itemId
// @access  Private
export const updateCartItem = async (req, res, next) => {
  try {
    const { quantity, size, color } = req.body;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ message: 'Cart not found.' });

    const item = cart.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ message: 'Cart item not found.' });

    if (quantity !== undefined) {
      const q = Number(quantity);
      if (q <= 0) {
        item.deleteOne();
        await cart.save();
        const updated = await getPopulatedCart(req.user._id);
        return res.json({ message: 'Item removed from bag.', items: updated.items });
      }
      item.quantity = Math.min(20, q);
    }
    if (size !== undefined) item.size = size;
    if (color !== undefined) item.color = color;

    await cart.save();
    const updated = await getPopulatedCart(req.user._id);
    res.json({ message: 'Cart updated.', items: updated.items });
  } catch (err) {
    next(err);
  }
};

// @desc    Remove item from cart
// @route   DELETE /api/cart/:itemId
// @access  Private
export const removeCartItem = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ message: 'Cart not found.' });

    const item = cart.items.id(req.params.itemId);
    if (item) {
      item.deleteOne();
      await cart.save();
    }

    const updated = await getPopulatedCart(req.user._id);
    res.json({ message: 'Item removed from bag.', items: updated.items });
  } catch (err) {
    next(err);
  }
};

// @desc    Clear cart
// @route   DELETE /api/cart
// @access  Private
export const clearCart = async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
    res.json({ message: 'Cart cleared.', items: [] });
  } catch (err) {
    next(err);
  }
};

// @desc    Merge guest localStorage cart on login
// @route   POST /api/cart/sync
// @access  Private
export const syncCart = async (req, res, next) => {
  try {
    const { items = [] } = req.body;
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) cart = new Cart({ user: req.user._id, items: [] });

    for (const incoming of items) {
      if (!incoming?.productId || !/^[0-9a-fA-F]{24}$/.test(incoming.productId)) continue;
      const product = await Product.findById(incoming.productId);
      if (!product) continue;
      const size = incoming.size || product.sizes[0] || 'M';
      const color = incoming.color || product.colors[0]?.name || 'Black';
      const qty = Math.max(1, Math.min(20, Number(incoming.quantity) || 1));

      const existingIdx = cart.items.findIndex(
        (i) => i.product.toString() === incoming.productId && i.size === size && i.color === color
      );
      if (existingIdx > -1) {
        cart.items[existingIdx].quantity = Math.max(cart.items[existingIdx].quantity, qty);
      } else {
        cart.items.push({ product: incoming.productId, quantity: qty, size, color });
      }
    }

    await cart.save();
    const updated = await getPopulatedCart(req.user._id);
    res.json({ items: updated.items });
  } catch (err) {
    next(err);
  }
};
