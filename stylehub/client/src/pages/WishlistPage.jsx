import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatCurrency } from '../utils/format.js';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

const WishlistPage = () => {
  const { products, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();

  const handleMoveToCart = async (product) => {
    await addToCart(product, {
      size: product.sizes?.[0] || 'M',
      color: product.colors?.[0]?.name || 'Black',
      quantity: 1,
      openDrawer: true,
    });
    await removeFromWishlist(product._id);
  };

  return (
    <div className="page-transition container-editorial py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'Wishlist' }]} />

      <div className="border-b border-beige-200 py-6 mb-10">
        <h1 className="font-serif text-3xl sm:text-4xl text-obsidian">Saved Wishlist</h1>
        <p className="text-xs uppercase tracking-[0.18em] text-neutral-500 mt-1.5">
          {products.length} piece{products.length === 1 ? '' : 's'} saved for later
        </p>
      </div>

      {products.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Save pieces you love by tapping the heart icon on any product, and revisit them anytime."
          actionLabel="Explore Styles"
          actionTo="/products"
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <div key={product._id} className="group flex flex-col bg-white border border-beige-200">
              <div className="relative aspect-[3/4] overflow-hidden bg-ivory">
                <Link to={`/product/${product.slug}`}>
                  <img
                    src={product.images?.[0]}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </Link>
                <button
                  type="button"
                  onClick={() => removeFromWishlist(product._id)}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-neutral-700 hover:bg-rose-700 hover:text-white flex items-center justify-center transition-colors"
                  aria-label="Remove from wishlist"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-4 flex flex-col flex-1 gap-2">
                <p className="text-[10px] uppercase tracking-[0.18em] text-beige-600 font-semibold">
                  {product.brand}
                </p>
                <Link
                  to={`/product/${product.slug}`}
                  className="text-sm font-medium text-obsidian hover:text-beige-700 line-clamp-1"
                >
                  {product.name}
                </Link>
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-sm font-semibold text-obsidian">
                    {formatCurrency(product.discountedPrice)}
                  </span>
                  {product.originalPrice > product.discountedPrice && (
                    <span className="text-xs text-neutral-400 line-through">
                      {formatCurrency(product.originalPrice)}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleMoveToCart(product)}
                  className="btn-primary w-full py-2.5 mt-auto text-[11px]"
                >
                  <ShoppingBag className="w-3.5 h-3.5" /> Move to Bag
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default WishlistPage;
