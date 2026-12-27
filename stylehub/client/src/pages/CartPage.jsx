import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Minus, Plus, Trash2, Tag, X, ArrowRight, ArrowLeft } from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatCurrency, DELIVERY_FREE_THRESHOLD } from '../utils/format.js';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

const CartPage = () => {
  const { items, coupon, setCoupon, totals, updateCartItem, removeFromCart } = useCart();
  const { toast } = useToast();
  const [couponInput, setCouponInput] = useState('');
  const [applying, setApplying] = useState(false);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    try {
      const { data } = await api.post('/coupons/apply', {
        code: couponInput.trim(),
        subtotal: totals.discountedSubtotal,
      });
      setCoupon({ code: data.code, discount: data.discount, description: data.description });
      toast.success(data.message);
      setCouponInput('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setApplying(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="page-transition container-editorial py-14">
        <Breadcrumb items={[{ label: 'Shopping Bag' }]} />
        <div className="mt-8">
          <EmptyState
            icon={ShoppingBag}
            title="Your shopping bag is empty"
            description="Looks like you haven't added anything yet. Explore our latest arrivals and signature staples."
            actionLabel="Continue Shopping"
            actionTo="/products"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="page-transition container-editorial py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'Shopping Bag' }]} />

      <div className="flex items-end justify-between border-b border-beige-200 py-6 mb-8">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl text-obsidian">Shopping Bag</h1>
          <p className="text-xs uppercase tracking-[0.18em] text-neutral-500 mt-1.5">
            {totals.itemCount} item{totals.itemCount === 1 ? '' : 's'} ready for checkout
          </p>
        </div>
        <Link
          to="/products"
          className="hidden sm:inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-obsidian hover:text-beige-700"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Continue Shopping
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Cart Items List */}
        <div className="lg:col-span-8 space-y-6">
          {items.map((item) => {
            const p = item.product;
            if (!p) return null;
            return (
              <div
                key={item._id}
                className="flex flex-col sm:flex-row gap-5 pb-6 border-b border-beige-200"
              >
                <Link
                  to={`/product/${p.slug}`}
                  className="w-28 h-36 bg-ivory shrink-0 overflow-hidden"
                >
                  <img
                    src={p.images?.[0]}
                    alt={p.name}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                  />
                </Link>

                <div className="flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.2em] text-beige-600 font-semibold">
                          {p.brand}
                        </p>
                        <Link
                          to={`/product/${p.slug}`}
                          className="font-serif text-lg text-obsidian hover:text-beige-700"
                        >
                          {p.name}
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item._id)}
                        className="text-neutral-400 hover:text-rose-700 transition-colors"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Variant Selectors */}
                    <div className="flex flex-wrap items-center gap-4 mt-3">
                      <label className="text-xs text-neutral-500 flex items-center gap-2">
                        <span>Size:</span>
                        <select
                          value={item.size}
                          onChange={(e) => updateCartItem(item._id, { size: e.target.value })}
                          className="border border-neutral-300 bg-white px-2.5 py-1 text-xs text-obsidian focus:border-obsidian focus:outline-none"
                        >
                          {(p.sizes || ['XS', 'S', 'M', 'L', 'XL', 'XXL']).map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="text-xs text-neutral-500 flex items-center gap-2">
                        <span>Color:</span>
                        <select
                          value={item.color}
                          onChange={(e) => updateCartItem(item._id, { color: e.target.value })}
                          className="border border-neutral-300 bg-white px-2.5 py-1 text-xs text-obsidian focus:border-obsidian focus:outline-none"
                        >
                          {(p.colors || [{ name: 'Black' }]).map((c) => (
                            <option key={c.name} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>

                  {/* Quantity & Price */}
                  <div className="flex items-center justify-between pt-2">
                    <div className="inline-flex items-center border border-neutral-300 h-9">
                      <button
                        type="button"
                        onClick={() => updateCartItem(item._id, { quantity: item.quantity - 1 })}
                        className="px-3 h-full hover:bg-ivory"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartItem(item._id, { quantity: item.quantity + 1 })}
                        className="px-3 h-full hover:bg-ivory"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="text-base font-semibold text-obsidian">
                        {formatCurrency(p.discountedPrice * item.quantity)}
                      </p>
                      {p.originalPrice > p.discountedPrice && (
                        <p className="text-xs text-neutral-400 line-through">
                          {formatCurrency(p.originalPrice * item.quantity)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Order Summary Sidebar */}
        <aside className="lg:col-span-4">
          <div className="bg-ivory border border-beige-200 p-6 sm:p-7 sticky top-24 space-y-6">
            <h2 className="font-serif text-2xl text-obsidian pb-3 border-b border-beige-200">
              Order Summary
            </h2>

            {/* Coupon Box */}
            <div>
              <label className="label-editorial">Promo Code</label>
              {coupon ? (
                <div className="flex items-center justify-between bg-white border border-obsidian px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <Tag className="w-3.5 h-3.5 text-beige-700" />
                    <span className="font-semibold tracking-wider">{coupon.code}</span>
                    <span className="text-emerald-700">(-{formatCurrency(coupon.discount)})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCoupon(null)}
                    className="text-neutral-400 hover:text-obsidian"
                    aria-label="Remove coupon"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="e.g. FIRST20"
                    className="input-field py-2.5 text-xs flex-1 uppercase"
                  />
                  <button type="submit" disabled={applying} className="btn-outline py-2 px-4">
                    {applying ? '...' : 'Apply'}
                  </button>
                </form>
              )}
              <p className="text-[11px] text-neutral-500 mt-1.5">
                Try: <span className="font-medium text-obsidian">STYLE10</span>,{' '}
                <span className="font-medium text-obsidian">FIRST20</span>,{' '}
                <span className="font-medium text-obsidian">ATELIER500</span>
              </p>
            </div>

            {/* Price Breakdown */}
            <dl className="space-y-3 text-sm pt-2 border-t border-beige-200">
              <div className="flex justify-between">
                <dt className="text-neutral-600">Subtotal (MRP)</dt>
                <dd className="text-obsidian">{formatCurrency(totals.originalSubtotal)}</dd>
              </div>
              {totals.productDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>Product Discount</dt>
                  <dd>-{formatCurrency(totals.productDiscount)}</dd>
                </div>
              )}
              {totals.couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>Coupon ({coupon?.code})</dt>
                  <dd>-{formatCurrency(totals.couponDiscount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-neutral-600">Delivery Charges</dt>
                <dd className={totals.deliveryCharge === 0 ? 'text-emerald-700 font-medium' : ''}>
                  {totals.deliveryCharge === 0 ? 'FREE' : formatCurrency(totals.deliveryCharge)}
                </dd>
              </div>
              {totals.deliveryCharge > 0 && (
                <p className="text-[11px] text-neutral-500">
                  Free delivery on orders above {formatCurrency(DELIVERY_FREE_THRESHOLD)}.
                </p>
              )}
              <div className="flex justify-between pt-4 border-t border-beige-300 text-base font-semibold text-obsidian">
                <dt>Final Total</dt>
                <dd>{formatCurrency(totals.total)}</dd>
              </div>
            </dl>

            <div className="space-y-2.5 pt-2">
              <Link to="/checkout" className="btn-primary w-full py-3.5">
                Proceed to Checkout <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/products" className="btn-outline w-full py-3 sm:hidden">
                Continue Shopping
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default CartPage;
