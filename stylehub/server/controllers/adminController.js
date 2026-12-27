import Order, { ORDER_STATUSES } from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Payment from '../models/Payment.js';
import { restoreProductsStock } from '../utils/pricing.js';

// @desc    Admin dashboard analytics & recent orders
// @route   GET /api/admin/stats
// @access  Admin
export const getDashboardStats = async (_req, res, next) => {
  try {
    const [
      totalOrders,
      totalCustomers,
      totalProducts,
      revenueAgg,
      recentOrders,
      statusBreakdown,
      lowStockProducts,
      monthlySales,
    ] = await Promise.all([
      Order.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      Product.countDocuments(),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'Cancelled' } } },
        { $group: { _id: null, totalSales: { $sum: '$totalAmount' } } },
      ]),
      Order.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('user', 'name email'),
      Order.aggregate([
        { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
      ]),
      Product.find({ stock: { $lte: 10 } })
        .select('name stock categoryName discountedPrice')
        .sort({ stock: 1 })
        .limit(6),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'Cancelled' } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            sales: { $sum: '$totalAmount' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 6 },
      ]),
    ]);

    const totalSales = revenueAgg[0]?.totalSales || 0;
    const pendingReturns = await Order.countDocuments({ 'returnRequest.status': 'Requested' });

    res.json({
      stats: {
        totalSales,
        totalOrders,
        totalCustomers,
        totalProducts,
        pendingReturns,
      },
      recentOrders,
      statusBreakdown,
      lowStockProducts,
      monthlySales,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all orders (Admin)
// @route   GET /api/admin/orders
// @access  Admin
export const getAllOrders = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status && ORDER_STATUSES.includes(req.query.status)) {
      filter.orderStatus = req.query.status;
    }
    if (req.query.returnsOnly === 'true') {
      filter['returnRequest.requested'] = true;
    }

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .populate('user', 'name email phone')
      .populate('paymentRef', 'method status transactionReference mode');

    res.json({ orders });
  } catch (err) {
    next(err);
  }
};

// @desc    Update order status (Admin)
// @route   PUT /api/admin/orders/:id/status
// @access  Admin
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { orderStatus, note } = req.body;
    if (!ORDER_STATUSES.includes(orderStatus)) {
      return res.status(400).json({ message: 'Invalid order status.' });
    }

    const existing = await Order.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Order not found.' });

    if (existing.orderStatus === 'Cancelled') {
      if (orderStatus === 'Cancelled') {
        return res.json({ message: 'Order is already cancelled.', order: existing });
      }
      return res.status(400).json({ message: 'Cancelled orders cannot be reopened.' });
    }

    const statusNote = note?.trim() || `Order marked as ${orderStatus} by admin.`;

    if (orderStatus === 'Cancelled') {
      // Atomic transition guarantees stock & soldCount are restored exactly once
      const reason = note?.trim() || 'Cancelled by administrator';
      const cancelledOrder = await Order.findOneAndUpdate(
        { _id: req.params.id, orderStatus: { $ne: 'Cancelled' } },
        {
          $set: {
            orderStatus: 'Cancelled',
            cancellation: {
              requested: true,
              reason,
              cancelledAt: new Date(),
            },
            ...(existing.paymentStatus === 'Paid' ? { paymentStatus: 'Refunded' } : {}),
          },
          $push: {
            statusHistory: { status: 'Cancelled', note: reason },
          },
        },
        { new: true }
      );

      if (!cancelledOrder) {
        const latest = await Order.findById(req.params.id);
        return res.json({ message: 'Order is already cancelled.', order: latest });
      }

      if (existing.paymentStatus === 'Paid' && cancelledOrder.paymentRef) {
        await Payment.findByIdAndUpdate(cancelledOrder.paymentRef, { status: 'Refunded' });
      }

      await restoreProductsStock(cancelledOrder.items);
      return res.json({ message: 'Order cancelled and stock restored.', order: cancelledOrder });
    }

    const setFields = { orderStatus };
    if (orderStatus === 'Delivered' && existing.paymentMethod === 'COD') {
      setFields.paymentStatus = 'Paid';
    }

    const updatedOrder = await Order.findOneAndUpdate(
      { _id: req.params.id, orderStatus: { $ne: 'Cancelled' } },
      {
        $set: setFields,
        $push: { statusHistory: { status: orderStatus, note: statusNote } },
      },
      { new: true }
    );

    if (!updatedOrder) {
      return res.status(400).json({ message: 'Cancelled orders cannot be reopened.' });
    }

    if (
      orderStatus === 'Delivered' &&
      existing.paymentMethod === 'COD' &&
      updatedOrder.paymentRef
    ) {
      await Payment.findByIdAndUpdate(updatedOrder.paymentRef, {
        status: 'Captured',
        paidAt: new Date(),
      });
    }

    res.json({ message: `Order updated to ${orderStatus}.`, order: updatedOrder });
  } catch (err) {
    next(err);
  }
};

// @desc    Update return request status (Admin)
// @route   PUT /api/admin/orders/:id/return
// @access  Admin
export const updateReturnStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Approved', 'Rejected', 'Completed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid return decision.' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    order.returnRequest.status = status;
    order.returnRequest.resolvedAt = new Date();

    if (status === 'Completed' && order.paymentStatus === 'Paid') {
      order.paymentStatus = 'Refunded';
      await Payment.findByIdAndUpdate(order.paymentRef, { status: 'Refunded' });
    }

    await order.save();
    res.json({ message: `Return request ${status.toLowerCase()}.`, order });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all registered customers with order stats (Admin)
// @route   GET /api/admin/customers
// @access  Admin
export const getCustomers = async (_req, res, next) => {
  try {
    const users = await User.find({ role: 'customer' })
      .select('-password')
      .sort({ createdAt: -1 });

    const orderStats = await Order.aggregate([
      {
        $group: {
          _id: '$user',
          orderCount: { $sum: 1 },
          totalSpent: {
            $sum: {
              $cond: [{ $ne: ['$orderStatus', 'Cancelled'] }, '$totalAmount', 0],
            },
          },
          lastOrderDate: { $max: '$createdAt' },
        },
      },
    ]);

    const statMap = new Map(orderStats.map((s) => [s._id.toString(), s]));
    const customers = users.map((u) => {
      const stat = statMap.get(u._id.toString());
      return {
        ...u.toObject(),
        orderCount: stat?.orderCount || 0,
        totalSpent: stat?.totalSpent || 0,
        lastOrderDate: stat?.lastOrderDate || null,
      };
    });

    res.json({ customers });
  } catch (err) {
    next(err);
  }
};

// @desc    Get specific customer's order history (Admin)
// @route   GET /api/admin/customers/:id/orders
// @access  Admin
export const getCustomerOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.params.id }).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
};

// @desc    Apply bulk discount to a category or product set (Admin)
// @route   PUT /api/admin/discounts/bulk
// @access  Admin
export const applyBulkDiscount = async (req, res, next) => {
  try {
    const { gender, categorySlug, discountPercent } = req.body;
    const pct = Math.max(0, Math.min(80, Number(discountPercent) || 0));

    const filter = {};
    if (gender && gender !== 'all') filter.gender = gender;
    if (categorySlug && categorySlug !== 'all') filter.categorySlug = categorySlug;

    const products = await Product.find(filter);
    for (const product of products) {
      product.discountedPrice = Math.round(product.originalPrice * (1 - pct / 100));
      product.discountPercent = pct;
      product.isOnSale = pct >= 15;
      await product.save();
    }

    res.json({
      message: `Applied ${pct}% discount to ${products.length} product(s).`,
      updatedCount: products.length,
    });
  } catch (err) {
    next(err);
  }
};
