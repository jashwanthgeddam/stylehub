import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Heart,
  ShoppingBag,
  Ruler,
  Truck,
  ShieldCheck,
  RotateCcw,
  Minus,
  Plus,
  CheckCircle2,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';
import { formatCurrency, formatDate } from '../utils/format.js';
import { useCart } from '../context/CartContext.jsx';
import { useWishlist } from '../context/WishlistContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useRecentlyViewed } from '../context/RecentlyViewedContext.jsx';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import Spinner from '../components/common/Spinner.jsx';
import RatingStars from '../components/product/RatingStars.jsx';
import SizeGuideModal from '../components/product/SizeGuideModal.jsx';
import ProductCard from '../components/product/ProductCard.jsx';
import QuickViewModal from '../components/product/QuickViewModal.jsx';

const ProductDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { addViewed } = useRecentlyViewed();

  const [product, setProduct] = useState(null);
  const [notFoundError, setNotFoundError] = useState('');
  const [reviews, setReviews] = useState([]);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Delivery PIN checker
  const [pinCode, setPinCode] = useState('');
  const [pinStatus, setPinStatus] = useState(null);
  const [pinLoading, setPinLoading] = useState(false);

  // Review form
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    const loadProduct = async () => {
      setLoading(true);
      setNotFoundError('');
      try {
        const { data } = await api.get(`/products/${slug}`);
        if (!active) return;
        setProduct(data.product);
        setReviews(data.reviews || []);
        setRelated(data.related || []);
        setActiveImage(0);
        setSelectedSize(data.product.sizes?.[0] || 'M');
        setSelectedColor(data.product.colors?.[0]?.name || 'Black');
        setQuantity(1);
        addViewed(data.product);
      } catch (err) {
        if (active) {
          setProduct(null);
          setNotFoundError(getErrorMessage(err));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProduct();
    return () => {
      active = false;
    };
  }, [slug, addViewed]);

  const handleCheckPin = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pinCode.trim())) {
      setPinStatus({ error: 'Please enter a valid 6-digit PIN code.' });
      return;
    }
    setPinLoading(true);
    try {
      const { data } = await api.get(`/products/check-pincode/${pinCode.trim()}`);
      setPinStatus({ ok: true, message: data.message, cod: data.codAvailable });
    } catch (err) {
      setPinStatus({ error: getErrorMessage(err) });
    } finally {
      setPinLoading(false);
    }
  };

  const handleAddToCart = async () => {
    await addToCart(product, {
      size: selectedSize,
      color: selectedColor,
      quantity,
      openDrawer: true,
    });
  };

  const handleBuyNow = async () => {
    await addToCart(product, {
      size: selectedSize,
      color: selectedColor,
      quantity,
      openDrawer: false,
    });
    navigate('/checkout');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Please sign in to submit a review.');
      navigate('/login');
      return;
    }
    setSubmittingReview(true);
    try {
      const { data } = await api.post(`/reviews/${product._id}`, reviewForm);
      setReviews(data.reviews);
      setProduct((prev) => ({
        ...prev,
        rating: data.rating,
        numReviews: data.numReviews,
      }));
      setReviewForm({ rating: 5, title: '', comment: '' });
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <Spinner fullScreen label="Loading garment details..." />;
  if (!product) {
    return (
      <div className="container-editorial py-24 text-center max-w-lg mx-auto">
        <p className="section-eyebrow">STYLEHUB Catalog</p>
        <h1 className="font-serif text-3xl text-obsidian mb-3">Product Not Found</h1>
        <p className="text-sm text-neutral-600 mb-6">
          {notFoundError || 'This item may have been removed or the link may be incorrect.'}
        </p>
        <Link to="/products" className="btn-primary">
          Browse All Products
        </Link>
      </div>
    );
  }

  const wished = isWishlisted(product._id);

  return (
    <div className="page-transition container-editorial py-10 sm:py-14">
      <Breadcrumb
        items={[
          { label: product.gender, to: `/products?gender=${product.gender}` },
          {
            label: product.categoryName,
            to: `/products?gender=${product.gender}&category=${product.categorySlug}`,
          },
          { label: product.name },
        ]}
      />

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 mt-8">
        {/* Image Gallery */}
        <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
          {product.images?.length > 1 && (
            <div className="flex sm:flex-col gap-3 sm:w-20 shrink-0 overflow-x-auto sm:overflow-visible">
              {product.images.map((src, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`w-16 h-20 sm:w-20 sm:h-24 shrink-0 overflow-hidden border-2 transition-all ${
                    activeImage === i ? 'border-obsidian' : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                >
                  <img src={src} alt={`${product.name} view ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="relative flex-1 aspect-[3/4] bg-ivory overflow-hidden">
            <img
              src={product.images?.[activeImage] || product.images?.[0]}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {product.discountPercent > 0 && (
              <span className="absolute top-4 left-4 bg-obsidian text-white text-[11px] font-medium uppercase tracking-[0.18em] px-3 py-1">
                {product.discountPercent}% OFF
              </span>
            )}
          </div>
        </div>

        {/* Details Column */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-beige-600 font-semibold mb-2">
              {product.brand}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl text-obsidian leading-tight mb-3">
              {product.name}
            </h1>
            <div className="flex items-center gap-4">
              <RatingStars rating={product.rating} count={product.numReviews} showValue size="md" />
              <span className="text-xs text-emerald-700 font-medium">
                {product.stock > 0 ? `In Stock (${product.stock} left)` : 'Out of Stock'}
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-3 pb-5 border-b border-beige-200">
            <span className="text-2xl sm:text-3xl font-semibold text-obsidian">
              {formatCurrency(product.discountedPrice)}
            </span>
            {product.originalPrice > product.discountedPrice && (
              <>
                <span className="text-base text-neutral-400 line-through">
                  {formatCurrency(product.originalPrice)}
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider text-beige-700">
                  Save {formatCurrency(product.originalPrice - product.discountedPrice)}
                </span>
              </>
            )}
            <span className="text-[11px] text-neutral-500 ml-auto">Inclusive of all taxes</span>
          </div>

          <p className="text-sm text-neutral-600 leading-relaxed">{product.description}</p>

          {/* Colors */}
          {product.colors?.length > 0 && (
            <div>
              <p className="label-editorial">
                Color: <span className="text-obsidian font-semibold">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-3">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    title={c.name}
                    className={`w-9 h-9 rounded-full border-2 p-0.5 transition-all ${
                      selectedColor === c.name ? 'border-obsidian scale-110' : 'border-transparent'
                    }`}
                  >
                    <span
                      className="block w-full h-full rounded-full border border-neutral-300"
                      style={{ backgroundColor: c.hex }}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sizes */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="label-editorial mb-0">
                Size: <span className="text-obsidian font-semibold">{selectedSize}</span>
              </p>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs underline underline-offset-4 text-obsidian hover:text-beige-700"
              >
                <Ruler className="w-3.5 h-3.5" /> Size Guide
              </button>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((s) => {
                const available = product.sizes?.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={!available}
                    onClick={() => setSelectedSize(s)}
                    className={`min-w-[52px] h-11 px-3 text-xs font-medium border transition-colors ${
                      !available
                        ? 'border-neutral-200 text-neutral-300 line-through cursor-not-allowed'
                        : selectedSize === s
                          ? 'bg-obsidian text-white border-obsidian'
                          : 'border-neutral-300 text-obsidian hover:border-obsidian'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Action Buttons */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-neutral-300 h-12">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 h-full hover:bg-ivory"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-medium">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  className="px-3.5 h-full hover:bg-ivory"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handleAddToCart}
                className="btn-primary flex-1 h-12"
              >
                <ShoppingBag className="w-4 h-4" />
                {product.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                className={`w-12 h-12 border flex items-center justify-center transition-colors ${
                  wished
                    ? 'bg-obsidian text-white border-obsidian'
                    : 'border-neutral-300 text-obsidian hover:border-obsidian'
                }`}
                aria-label="Add to wishlist"
              >
                <Heart className={`w-4 h-4 ${wished ? 'fill-current' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleBuyNow}
              className="btn-beige w-full h-12"
            >
              Buy Now
            </button>
          </div>

          {/* Delivery PIN Checker */}
          <div className="bg-ivory border border-beige-200 p-4 space-y-3">
            <p className="text-[11px] uppercase tracking-[0.18em] font-semibold text-obsidian flex items-center gap-2">
              <Truck className="w-4 h-4" /> Check Delivery Availability
            </p>
            <form onSubmit={handleCheckPin} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit PIN code"
                className="input-field py-2.5 text-xs flex-1"
              />
              <button type="submit" disabled={pinLoading} className="btn-outline py-2 px-4">
                {pinLoading ? '...' : 'Check'}
              </button>
            </form>
            {pinStatus?.error && <p className="text-xs text-rose-700">{pinStatus.error}</p>}
            {pinStatus?.ok && (
              <p className="text-xs text-emerald-800 flex items-start gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {pinStatus.message} {pinStatus.cod ? 'Cash on Delivery available.' : ''}
                </span>
              </p>
            )}
          </div>

          {/* Guarantees */}
          <div className="grid grid-cols-3 gap-3 text-center py-3 border-y border-beige-200 text-[11px] text-neutral-600">
            <div className="flex flex-col items-center gap-1">
              <ShieldCheck className="w-4 h-4 text-obsidian" strokeWidth={1.5} />
              <span>Authentic Quality</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <RotateCcw className="w-4 h-4 text-obsidian" strokeWidth={1.5} />
              <span>15-Day Returns</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <Truck className="w-4 h-4 text-obsidian" strokeWidth={1.5} />
              <span>Free Above ₹1,499</span>
            </div>
          </div>

          {/* Specifications */}
          {product.specifications?.length > 0 && (
            <div>
              <h3 className="label-editorial">Product Specifications</h3>
              <dl className="divide-y divide-beige-100 border border-beige-200 text-sm">
                {product.specifications.map((spec, idx) => (
                  <div key={idx} className="grid grid-cols-3 px-4 py-2.5 bg-white">
                    <dt className="text-neutral-500">{spec.label}</dt>
                    <dd className="col-span-2 text-obsidian font-medium">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="mt-20 pt-14 border-t border-beige-200">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <p className="section-eyebrow">Verified Feedback</p>
            <h2 className="section-title mb-3">Customer Reviews</h2>
            <div className="flex items-center gap-3 mb-8">
              <RatingStars rating={product.rating} size="md" showValue />
              <span className="text-sm text-neutral-500">
                Based on {product.numReviews} review{product.numReviews === 1 ? '' : 's'}
              </span>
            </div>

            <form onSubmit={handleSubmitReview} className="bg-ivory border border-beige-200 p-6 space-y-4">
              <h3 className="font-serif text-xl text-obsidian">Write a Review</h3>
              <div>
                <p className="label-editorial">Rating</p>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewForm((f) => ({ ...f, rating: star }))}
                      className={`w-9 h-9 border text-xs font-semibold transition-colors ${
                        reviewForm.rating >= star
                          ? 'bg-obsidian text-white border-obsidian'
                          : 'bg-white text-neutral-400 border-neutral-300'
                      }`}
                    >
                      {star}★
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label-editorial">Title (optional)</label>
                <input
                  type="text"
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Summarize your impression"
                  className="input-field py-2.5"
                />
              </div>
              <div>
                <label className="label-editorial">Your Review</label>
                <textarea
                  rows={3}
                  required
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                  placeholder="Share details on fit, fabric, and feel..."
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={submittingReview} className="btn-primary w-full">
                {submittingReview ? 'Submitting...' : isAuthenticated ? 'Submit Review' : 'Sign In to Review'}
              </button>
              {!isAuthenticated && (
                <p className="text-xs text-neutral-500 text-center">
                  <Link to="/login" className="underline text-obsidian">Sign in</Link> to post a verified review.
                </p>
              )}
            </form>
          </div>

          <div className="lg:col-span-7 space-y-5">
            {reviews.length === 0 ? (
              <p className="text-sm text-neutral-500 py-8">
                No reviews yet. Be the first to share your thoughts on this piece.
              </p>
            ) : (
              reviews.map((rev) => (
                <article key={rev._id} className="border-b border-beige-200 pb-6 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <RatingStars rating={rev.rating} />
                    <span className="text-xs text-neutral-400">{formatDate(rev.createdAt)}</span>
                  </div>
                  {rev.title && <h4 className="font-medium text-obsidian">{rev.title}</h4>}
                  <p className="text-sm text-neutral-600 leading-relaxed">{rev.comment}</p>
                  <p className="text-xs text-neutral-500 pt-1">
                    {rev.userName}{' '}
                    {rev.isVerifiedPurchase && (
                      <span className="ml-2 text-[10px] uppercase tracking-wider px-2 py-0.5 bg-beige-100 text-beige-700 font-semibold">
                        Verified Buyer
                      </span>
                    )}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 pt-14 border-t border-beige-200">
          <div className="mb-10">
            <p className="section-eyebrow">Complete The Look</p>
            <h2 className="section-title">Related Products</h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} onQuickView={setQuickViewProduct} />
            ))}
          </div>
        </section>
      )}

      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        initialGender={product.gender}
      />
      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};

export default ProductDetailPage;
