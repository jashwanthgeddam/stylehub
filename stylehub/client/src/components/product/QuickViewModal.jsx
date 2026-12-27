import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X, Heart, ShoppingBag, Minus, Plus, ArrowRight } from 'lucide-react';
import { formatCurrency } from '../../utils/format.js';
import { useCart } from '../../context/CartContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';
import RatingStars from './RatingStars.jsx';

const QuickViewModal = ({ product, onClose }) => {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);

  useEffect(() => {
    if (product) {
      setSize(product.sizes?.[0] || 'M');
      setColor(product.colors?.[0]?.name || 'Black');
      setQty(1);
      setActiveImg(0);
    }
  }, [product]);

  if (!product) return null;
  const wished = isWishlisted(product._id);

  const handleAdd = async () => {
    await addToCart(product, { size, color, quantity: qty, openDrawer: true });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${product.name}`}
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 max-h-[90vh] overflow-y-auto shadow-2xl border border-beige-200 animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image Side */}
        <div className="relative bg-ivory aspect-[3/4] md:aspect-auto">
          <img
            src={product.images?.[activeImg] || product.images?.[0]}
            alt={product.name}
            className="w-full h-full object-cover"
          />
          {product.discountPercent > 0 && (
            <span className="absolute top-4 left-4 bg-obsidian text-white text-[10px] uppercase tracking-[0.16em] px-2.5 py-1">
              -{product.discountPercent}%
            </span>
          )}
          {product.images?.length > 1 && (
            <div className="absolute bottom-4 left-4 flex gap-2">
              {product.images.slice(0, 3).map((src, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImg(i)}
                  className={`w-12 h-14 overflow-hidden border-2 transition-all ${
                    activeImg === i ? 'border-obsidian' : 'border-white/70 opacity-75'
                  }`}
                >
                  <img src={src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details Side */}
        <div className="p-6 sm:p-8 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-2">
            <p className="text-[11px] uppercase tracking-[0.2em] text-beige-600 font-semibold">
              {product.brand}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="text-neutral-400 hover:text-obsidian transition-colors"
              aria-label="Close quick view"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <h2 className="font-serif text-2xl sm:text-3xl text-obsidian mb-3 leading-snug">
            {product.name}
          </h2>

          <div className="mb-4">
            <RatingStars rating={product.rating} count={product.numReviews} showValue />
          </div>

          <div className="flex items-baseline gap-3 mb-5">
            <span className="text-xl font-semibold text-obsidian">
              {formatCurrency(product.discountedPrice)}
            </span>
            {product.originalPrice > product.discountedPrice && (
              <>
                <span className="text-sm text-neutral-400 line-through">
                  {formatCurrency(product.originalPrice)}
                </span>
                <span className="text-xs font-medium text-beige-700">
                  ({product.discountPercent}% OFF)
                </span>
              </>
            )}
          </div>

          <p className="text-sm text-neutral-600 leading-relaxed mb-6 line-clamp-3">
            {product.description}
          </p>

          {/* Colors */}
          {product.colors?.length > 0 && (
            <div className="mb-5">
              <p className="label-editorial">
                Color: <span className="text-obsidian">{color}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setColor(c.name)}
                    title={c.name}
                    className={`w-7 h-7 rounded-full border-2 p-0.5 transition-all ${
                      color === c.name ? 'border-obsidian scale-110' : 'border-transparent'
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
          <div className="mb-6">
            <p className="label-editorial">Select Size</p>
            <div className="flex flex-wrap gap-2">
              {(product.sizes || ['S', 'M', 'L', 'XL']).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={`min-w-[44px] h-10 px-3 text-xs font-medium border transition-colors ${
                    size === s
                      ? 'bg-obsidian text-white border-obsidian'
                      : 'border-neutral-300 text-obsidian hover:border-obsidian'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity + Buttons */}
          <div className="flex items-center gap-3 mb-5 mt-auto">
            <div className="inline-flex items-center border border-neutral-300 h-12">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3 h-full hover:bg-ivory transition-colors"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-9 text-center text-sm font-medium">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(20, q + 1))}
                className="px-3 h-full hover:bg-ivory transition-colors"
                aria-label="Increase quantity"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={(product.stock ?? 1) <= 0}
              onClick={handleAdd}
              className="btn-primary flex-1 h-12"
            >
              <ShoppingBag className="w-4 h-4" />
              {(product.stock ?? 1) <= 0 ? 'Out of Stock' : 'Add to Bag'}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              className={`w-12 h-12 border flex items-center justify-center transition-colors ${
                wished
                  ? 'border-obsidian bg-obsidian text-white'
                  : 'border-neutral-300 hover:border-obsidian'
              }`}
              aria-label="Toggle wishlist"
            >
              <Heart className={`w-4 h-4 ${wished ? 'fill-current' : ''}`} />
            </button>
          </div>

          <Link
            to={`/product/${product.slug}`}
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-obsidian hover:text-beige-700 transition-colors pt-2 border-t border-beige-200"
          >
            View Full Details <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default QuickViewModal;
