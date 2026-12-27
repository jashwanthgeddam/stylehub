import { Link } from 'react-router-dom';
import { X, ShoppingBag, Minus, Plus, Trash2, ArrowRight } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { formatCurrency, DELIVERY_FREE_THRESHOLD } from '../../utils/format.js';

const CartDrawer = () => {
  const { items, totals, isDrawerOpen, setIsDrawerOpen, updateCartItem, removeFromCart } = useCart();

  if (!isDrawerOpen) return null;

  const remainingForFree = Math.max(0, DELIVERY_FREE_THRESHOLD - totals.discountedSubtotal);

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/50 backdrop-blur-[2px] flex justify-end"
      onClick={() => setIsDrawerOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <aside
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl animate-slide-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-beige-200">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-obsidian" strokeWidth={1.5} />
            <h2 className="font-serif text-xl text-obsidian">
              Your Bag ({totals.itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsDrawerOpen(false)}
            className="text-neutral-500 hover:text-obsidian transition-colors"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping indicator */}
        {items.length > 0 && (
          <div className="px-6 py-3 bg-ivory border-b border-beige-200">
            <p className="text-[11px] uppercase tracking-[0.14em] text-obsidian mb-1.5">
              {remainingForFree === 0
                ? 'You unlocked complimentary express delivery!'
                : `Add ${formatCurrency(remainingForFree)} more for free delivery`}
            </p>
            <div className="w-full h-1 bg-beige-200 overflow-hidden">
              <div
                className="h-full bg-obsidian transition-all duration-500"
                style={{
                  width: `${Math.min(100, (totals.discountedSubtotal / DELIVERY_FREE_THRESHOLD) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-beige-400 mb-3" strokeWidth={1.2} />
              <p className="font-serif text-xl text-obsidian mb-1">Your bag is empty</p>
              <p className="text-xs text-neutral-500 mb-6">
                Discover our curated collections and add your favorites.
              </p>
              <Link
                to="/products"
                onClick={() => setIsDrawerOpen(false)}
                className="btn-primary"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            items.map((item) => {
              const p = item.product;
              if (!p) return null;
              return (
                <div key={item._id} className="flex gap-4 pb-5 border-b border-beige-100">
                  <Link
                    to={`/product/${p.slug}`}
                    onClick={() => setIsDrawerOpen(false)}
                    className="w-20 h-24 bg-ivory shrink-0 overflow-hidden"
                  >
                    <img
                      src={p.images?.[0]}
                      alt={p.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${p.slug}`}
                        onClick={() => setIsDrawerOpen(false)}
                        className="text-sm font-medium text-obsidian hover:text-beige-700 line-clamp-1"
                      >
                        {p.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item._id)}
                        className="text-neutral-400 hover:text-rose-700 transition-colors shrink-0"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Size: {item.size} &nbsp;•&nbsp; {item.color}
                    </p>
                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-neutral-300 h-8">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartItem(item._id, { quantity: item.quantity - 1 })
                          }
                          className="px-2.5 h-full hover:bg-ivory"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartItem(item._id, { quantity: item.quantity + 1 })
                          }
                          className="px-2.5 h-full hover:bg-ivory"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-obsidian">
                        {formatCurrency(p.discountedPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && (
          <div className="px-6 py-5 bg-ivory border-t border-beige-200 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-neutral-600">Subtotal</span>
              <span className="font-semibold text-obsidian">
                {formatCurrency(totals.discountedSubtotal)}
              </span>
            </div>
            <div className="flex justify-between text-xs text-neutral-500">
              <span>Delivery</span>
              <span>
                {totals.deliveryCharge === 0 ? 'Complimentary' : formatCurrency(totals.deliveryCharge)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <Link
                to="/cart"
                onClick={() => setIsDrawerOpen(false)}
                className="btn-outline py-3 px-4"
              >
                View Bag
              </Link>
              <Link
                to="/checkout"
                onClick={() => setIsDrawerOpen(false)}
                className="btn-primary py-3 px-4"
              >
                Checkout <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};

export default CartDrawer;
