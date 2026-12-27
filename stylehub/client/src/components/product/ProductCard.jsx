import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Eye, ShoppingBag } from 'lucide-react';
import { formatCurrency } from '../../utils/format.js';
import { useCart } from '../../context/CartContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';
import RatingStars from './RatingStars.jsx';

const FALLBACK_IMG =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800"><rect fill="%23F5F0E6" width="600" height="800"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%2376654E" font-family="Georgia,serif" font-size="28" letter-spacing="6">STYLEHUB</text></svg>';

const ProductCard = ({ product, onQuickView }) => {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [hovered, setHovered] = useState(false);

  if (!product) return null;
  const wished = isWishlisted(product._id);
  const outOfStock = (product.stock ?? 1) <= 0;
  const lowStock = !outOfStock && product.stock <= 5;
  const primaryImg = product.images?.[0] || FALLBACK_IMG;
  const secondaryImg = product.images?.[1] || primaryImg;

  const handleImgError = (e) => {
    if (e.currentTarget.src !== FALLBACK_IMG) {
      e.currentTarget.src = FALLBACK_IMG;
    }
  };

  return (
    <article
      className="group flex flex-col bg-white transition-all duration-300"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Image Container */}
      <div className="relative aspect-[3/4] overflow-hidden bg-ivory mb-3.5">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={hovered ? secondaryImg : primaryImg}
            alt={product.name}
            loading="lazy"
            onError={handleImgError}
            className={`w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
              outOfStock ? 'opacity-65 grayscale-[25%]' : ''
            }`}
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          {outOfStock ? (
            <span className="bg-neutral-800 text-white text-[10px] font-medium uppercase tracking-[0.14em] px-2.5 py-1">
              Sold Out
            </span>
          ) : (
            <>
              {product.discountPercent > 0 && (
                <span className="bg-obsidian text-white text-[10px] font-medium uppercase tracking-[0.14em] px-2.5 py-1">
                  -{product.discountPercent}%
                </span>
              )}
              {product.isNewArrival && (
                <span className="bg-beige-100/95 text-obsidian text-[10px] font-medium uppercase tracking-[0.14em] px-2.5 py-1 border border-beige-200">
                  New
                </span>
              )}
              {lowStock && (
                <span className="bg-amber-50/95 text-amber-800 text-[10px] font-medium uppercase tracking-[0.12em] px-2 py-0.5 border border-amber-200">
                  Only {product.stock} left
                </span>
              )}
            </>
          )}
        </div>

        {/* Top-right Actions: Wishlist & Quick View */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-sm border transition-all duration-300 ${
              wished
                ? 'bg-obsidian text-white border-obsidian'
                : 'bg-white/90 text-obsidian border-white hover:bg-obsidian hover:text-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${wished ? 'fill-current' : ''}`} strokeWidth={1.6} />
          </button>
          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              aria-label="Quick view"
              className="w-9 h-9 rounded-full bg-white/90 text-obsidian border border-white flex items-center justify-center backdrop-blur-sm opacity-100 md:opacity-0 md:group-hover:opacity-100 md:translate-y-1 md:group-hover:translate-y-0 transition-all duration-300 hover:bg-obsidian hover:text-white"
            >
              <Eye className="w-4 h-4" strokeWidth={1.6} />
            </button>
          )}
        </div>

        {/* Slide-up Add to Cart */}
        <button
          type="button"
          disabled={outOfStock}
          onClick={() =>
            addToCart(product, {
              size: product.sizes?.[0] || 'M',
              color: product.colors?.[0]?.name || 'Black',
              quantity: 1,
            })
          }
          className="absolute inset-x-3 bottom-3 bg-obsidian/95 text-white py-2.5 text-[11px] font-medium uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-all duration-300 md:opacity-0 md:translate-y-2 md:group-hover:opacity-100 md:group-hover:translate-y-0 hover:bg-obsidian disabled:bg-neutral-500 disabled:cursor-not-allowed"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          {outOfStock ? 'Out of Stock' : 'Add to Cart'}
        </button>
      </div>

      {/* Product Info */}
      <div className="flex flex-col flex-1 px-0.5">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[10px] uppercase tracking-[0.18em] text-beige-600 font-semibold truncate">
            {product.brand}
          </span>
          <RatingStars rating={product.rating} count={product.numReviews} />
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="text-sm font-medium text-obsidian hover:text-beige-700 transition-colors line-clamp-1 mb-1.5"
        >
          {product.name}
        </Link>

        <div className="flex items-baseline gap-2 mt-auto">
          <span className="text-sm font-semibold text-obsidian">
            {formatCurrency(product.discountedPrice)}
          </span>
          {product.originalPrice > product.discountedPrice && (
            <>
              <span className="text-xs text-neutral-400 line-through">
                {formatCurrency(product.originalPrice)}
              </span>
              <span className="text-[11px] font-medium text-beige-700">
                {product.discountPercent}% off
              </span>
            </>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
