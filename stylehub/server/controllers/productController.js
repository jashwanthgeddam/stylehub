import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Review from '../models/Review.js';
import { uploadImageBuffer } from '../config/cloudinary.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const slugify = (str) =>
  str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// @desc    Get products with filtering, search, sorting & pagination
// @route   GET /api/products
// @access  Public
export const getProducts = async (req, res, next) => {
  try {
    const {
      gender,
      category,
      search,
      minPrice,
      maxPrice,
      size,
      color,
      brand,
      minRating,
      sale,
      newArrival,
      trending,
      bestSeller,
      featured,
      sort = 'newest',
      page = 1,
      limit = 12,
      includeInactive,
    } = req.query;

    const filter = {};
    if (!(includeInactive === 'true' && req.user?.role === 'admin')) {
      filter.isActive = true;
    }

    if (gender && ['men', 'women', 'kids'].includes(gender.toLowerCase())) {
      filter.gender = gender.toLowerCase();
    }

    if (category) {
      const slugs = category.split(',').map((s) => s.trim().toLowerCase());
      filter.categorySlug = { $in: slugs };
    }

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { name: regex },
        { brand: regex },
        { categoryName: regex },
        { productType: regex },
        { tags: regex },
        { description: regex },
      ];
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.discountedPrice = {};
      if (minPrice !== undefined && minPrice !== '') filter.discountedPrice.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== '') filter.discountedPrice.$lte = Number(maxPrice);
    }

    if (size) {
      const sizes = size.split(',').map((s) => s.trim().toUpperCase());
      filter.sizes = { $in: sizes };
    }

    if (color) {
      const colors = color.split(',').map((c) => new RegExp(`^${escapeRegex(c.trim())}$`, 'i'));
      filter['colors.name'] = { $in: colors };
    }

    if (brand) {
      const brands = brand.split(',').map((b) => new RegExp(`^${escapeRegex(b.trim())}$`, 'i'));
      filter.brand = { $in: brands };
    }

    if (minRating) {
      filter.rating = { $gte: Number(minRating) };
    }

    if (sale === 'true') filter.isOnSale = true;
    if (newArrival === 'true') filter.isNewArrival = true;
    if (trending === 'true') filter.isTrending = true;
    if (bestSeller === 'true') filter.isBestSeller = true;
    if (featured === 'true') filter.isFeatured = true;

    const sortMap = {
      price_asc: { discountedPrice: 1 },
      price_desc: { discountedPrice: -1 },
      newest: { createdAt: -1 },
      best_selling: { soldCount: -1 },
      rating: { rating: -1, numReviews: -1 },
    };
    const sortQuery = sortMap[sort] || { createdAt: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [products, total, facetBrands, facetColors] = await Promise.all([
      Product.find(filter).sort(sortQuery).skip(skip).limit(limitNum),
      Product.countDocuments(filter),
      Product.distinct('brand', { isActive: true }),
      Product.distinct('colors.name', { isActive: true }),
    ]);

    res.json({
      products,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      facets: {
        brands: facetBrands.sort(),
        colors: facetColors.sort(),
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Live search suggestions
// @route   GET /api/products/suggestions?q=...
// @access  Public
export const getSearchSuggestions = async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.json({ products: [], categories: [], brands: [] });

    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');

    const [products, categories, brands] = await Promise.all([
      Product.find({
        isActive: true,
        $or: [
          { name: regex },
          { brand: regex },
          { categoryName: regex },
          { productType: regex },
          { tags: regex },
        ],
      })
        .select('name slug images discountedPrice originalPrice categoryName gender brand')
        .limit(6),
      Category.find({ isActive: true, name: regex }).select('name slug gender').limit(5),
      Product.distinct('brand', { isActive: true, brand: regex }),
    ]);

    res.json({ products, categories, brands: brands.slice(0, 4) });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single product by slug or ID + reviews + related
// @route   GET /api/products/:idOrSlug
// @access  Public
export const getProductByIdOrSlug = async (req, res, next) => {
  try {
    const param = req.params.idOrSlug;
    let product = null;

    if (/^[0-9a-fA-F]{24}$/.test(param)) {
      product = await Product.findById(param).populate('category', 'name slug gender');
    }
    if (!product) {
      product = await Product.findOne({ slug: param.toLowerCase() }).populate(
        'category',
        'name slug gender'
      );
    }

    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const [reviews, related] = await Promise.all([
      Review.find({ product: product._id }).sort({ createdAt: -1 }),
      Product.find({
        _id: { $ne: product._id },
        isActive: true,
        $or: [{ categorySlug: product.categorySlug }, { gender: product.gender }],
      })
        .sort({ isBestSeller: -1, rating: -1 })
        .limit(4),
    ]);

    res.json({ product, reviews, related });
  } catch (err) {
    next(err);
  }
};

// @desc    Check delivery availability by Indian 6-digit PIN code
// @route   GET /api/products/check-pincode/:pin
// @access  Public
export const checkPincode = async (req, res) => {
  const pin = (req.params.pin || '').trim();
  if (!/^\d{6}$/.test(pin)) {
    return res.status(400).json({ message: 'Please enter a valid 6-digit PIN code.' });
  }

  const firstDigit = Number(pin[0]);
  const estimatedDays = firstDigit <= 2 ? 3 : firstDigit <= 5 ? 4 : 5;
  const estDate = new Date();
  estDate.setDate(estDate.getDate() + estimatedDays);

  res.json({
    available: true,
    pinCode: pin,
    codAvailable: true,
    expressAvailable: firstDigit <= 4,
    estimatedDays,
    estimatedDate: estDate.toISOString(),
    message: `Delivery available to ${pin}. Estimated arrival in ${estimatedDays}-${estimatedDays + 1} business days.`,
  });
};

// @desc    Upload product image(s) (Admin)
// @route   POST /api/products/upload
// @access  Admin
export const uploadProductImages = async (req, res, next) => {
  try {
    const files = req.files || (req.file ? [req.file] : []);
    if (!files.length) {
      return res.status(400).json({ message: 'Please select at least one image file.' });
    }

    const uploads = await Promise.all(files.map((file) => uploadImageBuffer(file, req)));
    res.json({
      message: 'Images uploaded successfully.',
      urls: uploads.map((u) => u.url),
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create product (Admin)
// @route   POST /api/products
// @access  Admin
export const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      description,
      brand,
      gender,
      categorySlug,
      productType,
      originalPrice,
      discountedPrice,
      images,
      sizes,
      colors,
      stock,
      specifications,
      tags,
      isNewArrival,
      isTrending,
      isBestSeller,
      isFeatured,
      isOnSale,
    } = req.body;

    const category = await Category.findOne({ slug: categorySlug?.toLowerCase() });
    const baseSlug = slugify(name);
    const existingSlug = await Product.findOne({ slug: baseSlug });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const product = await Product.create({
      name,
      slug,
      sku: `SH-${gender.toUpperCase().slice(0, 1)}-${Date.now().toString().slice(-5)}`,
      description,
      brand: brand || 'STYLEHUB Atelier',
      gender,
      category: category?._id,
      categorySlug: categorySlug.toLowerCase(),
      categoryName: category?.name || categorySlug,
      productType: productType || category?.name || '',
      originalPrice: Number(originalPrice),
      discountedPrice: Number(discountedPrice ?? originalPrice),
      images,
      sizes: sizes?.length ? sizes : ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      colors: colors?.length ? colors : [{ name: 'Black', hex: '#111111' }],
      stock: Number(stock ?? 20),
      specifications: specifications || [],
      tags: tags || [],
      isNewArrival: Boolean(isNewArrival),
      isTrending: Boolean(isTrending),
      isBestSeller: Boolean(isBestSeller),
      isFeatured: Boolean(isFeatured),
      isOnSale: Boolean(isOnSale),
    });

    res.status(201).json({ message: 'Product created successfully.', product });
  } catch (err) {
    next(err);
  }
};

// @desc    Update product (Admin)
// @route   PUT /api/products/:id
// @access  Admin
export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    const updatable = [
      'name',
      'description',
      'brand',
      'gender',
      'productType',
      'originalPrice',
      'discountedPrice',
      'images',
      'sizes',
      'colors',
      'stock',
      'specifications',
      'tags',
      'isNewArrival',
      'isTrending',
      'isBestSeller',
      'isFeatured',
      'isOnSale',
      'isActive',
    ];

    updatable.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (['originalPrice', 'discountedPrice', 'stock'].includes(field)) {
          product[field] = Number(req.body[field]);
        } else {
          product[field] = req.body[field];
        }
      }
    });

    if (req.body.categorySlug) {
      const cat = await Category.findOne({ slug: req.body.categorySlug.toLowerCase() });
      product.categorySlug = req.body.categorySlug.toLowerCase();
      product.category = cat?._id || product.category;
      product.categoryName = cat?.name || req.body.categorySlug;
    }

    await product.save();
    res.json({ message: 'Product updated successfully.', product });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete product (Admin)
// @route   DELETE /api/products/:id
// @access  Admin
export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    await Review.deleteMany({ product: product._id });
    res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
