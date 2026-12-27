import Category from '../models/Category.js';

// @desc    List all active categories (grouped or filtered by gender)
// @route   GET /api/categories
// @access  Public
export const getCategories = async (req, res, next) => {
  try {
    const filter = { isActive: true };
    if (req.query.gender && ['men', 'women', 'kids'].includes(req.query.gender.toLowerCase())) {
      filter.gender = req.query.gender.toLowerCase();
    }

    const categories = await Category.find(filter).sort({ gender: 1, displayOrder: 1, name: 1 });
    const grouped = {
      men: categories.filter((c) => c.gender === 'men'),
      women: categories.filter((c) => c.gender === 'women'),
      kids: categories.filter((c) => c.gender === 'kids'),
    };

    res.json({ categories, grouped });
  } catch (err) {
    next(err);
  }
};
