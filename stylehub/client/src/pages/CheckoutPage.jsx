import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  CreditCard,
  Smartphone,
  Banknote,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatCurrency } from '../utils/format.js';
import Breadcrumb from '../components/common/Breadcrumb.jsx';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const PAYMENT_OPTIONS = [
  {
    id: 'RAZORPAY',
    title: 'Online Payment Gateway (Razorpay)',
    desc: 'Instant test-mode payment via Razorpay Checkout (UPI, NetBanking, Wallets, Cards).',
    icon: ShieldCheck,
  },
  {
    id: 'UPI',
    title: 'UPI',
    desc: 'Simulated test-mode UPI verification (Google Pay, PhonePe, Paytm).',
    icon: Smartphone,
  },
  {
    id: 'CARD',
    title: 'Debit / Credit Card',
    desc: 'Processed securely through our payment gateway in test mode. Card details are never stored.',
    icon: CreditCard,
  },
  {
    id: 'COD',
    title: 'Cash on Delivery',
    desc: 'Pay in cash or UPI when your order arrives at your doorstep.',
    icon: Banknote,
  },
];

const CheckoutPage = () => {
  const { items, coupon, totals, clearCart } = useCart();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const defaultAddr = user?.addresses?.[0] || {};
  const [form, setForm] = useState({
    fullName: defaultAddr.fullName || user?.name || '',
    email: user?.email || '',
    phone: defaultAddr.phone || user?.phone || '',
    addressLine: defaultAddr.addressLine || '',
    city: defaultAddr.city || '',
    state: defaultAddr.state || '',
    pinCode: defaultAddr.pinCode || '',
  });
  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY');
  const [upiId, setUpiId] = useState('');
  const [placing, setPlacing] = useState(false);

  if (!isAuthenticated) {
    return (
      <div className="container-editorial py-20 max-w-lg text-center">
        <Lock className="w-10 h-10 mx-auto text-obsidian mb-4" strokeWidth={1.4} />
        <h1 className="font-serif text-3xl text-obsidian mb-3">Sign in to Checkout</h1>
        <p className="text-sm text-neutral-600 mb-6">
          Please log in or create an account to save your delivery details and track your order.
        </p>
        <div className="flex justify-center gap-3">
          <Link to="/login" state={{ from: { pathname: '/checkout' } }} className="btn-primary">
            Sign In
          </Link>
          <Link to="/register" className="btn-outline">
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-editorial py-20 text-center">
        <h1 className="font-serif text-3xl text-obsidian mb-3">Your Bag is Empty</h1>
        <p className="text-sm text-neutral-600 mb-6">
          Add items to your shopping bag before proceeding to checkout.
        </p>
        <Link to="/products" className="btn-primary">
          Explore Collection
        </Link>
      </div>
    );
  }

  const updateField = (field, val) => setForm((prev) => ({ ...prev, [field]: val }));

  const finalizeOrder = async (paymentMeta = {}) => {
    const payload = {
      items: items.map((i) => ({
        productId: i.product._id,
        quantity: i.quantity,
        size: i.size,
        color: i.color,
      })),
      shippingAddress: form,
      paymentMethod,
      couponCode: coupon?.code || '',
      ...paymentMeta,
    };

    const { data } = await api.post('/orders', payload);
    await clearCart();
    toast.success('Order placed successfully!');
    navigate(`/order-confirmation/${data.order.orderId}`, { state: { order: data.order } });
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(form.pinCode.trim())) {
      toast.error('Please enter a valid 6-digit PIN code.');
      return;
    }
    if (paymentMethod === 'UPI' && upiId.trim() && !upiId.includes('@')) {
      toast.error('Please enter a valid UPI ID (e.g. name@upi).');
      return;
    }

    setPlacing(true);
    try {
      if (paymentMethod === 'COD') {
        await finalizeOrder();
        return;
      }

      // Server computes authoritative amount & creates a bound Payment record
      const orderItemsPayload = items.map((i) => ({
        productId: i.product._id,
        quantity: i.quantity,
        size: i.size,
        color: i.color,
      }));
      const { data: payOrder } = await api.post('/payments/create-order', {
        items: orderItemsPayload,
        couponCode: coupon?.code || '',
        method: paymentMethod,
      });

      if (payOrder.mode === 'razorpay_test' && payOrder.keyId) {
        const loaded = await loadRazorpayScript();
        if (!loaded) {
          throw new Error('Could not load Razorpay SDK. Check your internet connection.');
        }

        const rzp = new window.Razorpay({
          key: payOrder.keyId,
          amount: payOrder.amount,
          currency: payOrder.currency,
          name: 'STYLEHUB',
          description: 'Fashion & Clothing Order (Test Mode)',
          order_id: payOrder.orderId,
          prefill: {
            name: form.fullName,
            email: form.email,
            contact: form.phone,
          },
          theme: { color: '#111111' },
          handler: async (response) => {
            try {
              const { data: verified } = await api.post('/payments/verify', response);
              await finalizeOrder({
                razorpayOrderId: verified.orderId,
                razorpayPaymentId: verified.paymentId,
              });
            } catch (err) {
              toast.error(getErrorMessage(err));
              setPlacing(false);
            }
          },
          modal: {
            ondismiss: () => {
              setPlacing(false);
              toast.info('Payment window closed.');
            },
          },
        });
        rzp.open();
      } else {
        // Server verifies its own non-production test payment record
        const { data: verified } = await api.post('/payments/verify', {
          razorpay_order_id: payOrder.orderId,
        });
        await finalizeOrder({
          razorpayOrderId: verified.orderId,
          razorpayPaymentId: verified.paymentId,
        });
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
      setPlacing(false);
    }
  };

  return (
    <div className="page-transition container-editorial py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'Shopping Bag', to: '/cart' }, { label: 'Checkout' }]} />

      <div className="border-b border-beige-200 py-6 mb-10">
        <h1 className="font-serif text-3xl sm:text-4xl text-obsidian">Checkout</h1>
        <p className="text-xs uppercase tracking-[0.18em] text-neutral-500 mt-1.5">
          Secure Encrypted Order Placement &bull; Test Payment Mode
        </p>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Shipping & Payment */}
        <div className="lg:col-span-7 space-y-10">
          {/* Shipping Details */}
          <section className="space-y-5">
            <h2 className="font-serif text-2xl text-obsidian pb-2 border-b border-beige-200">
              1. Delivery Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="label-editorial">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  className="input-field"
                  placeholder="Enter recipient full name"
                />
              </div>

              <div>
                <label className="label-editorial">Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  className="input-field"
                  placeholder="name@example.com"
                />
              </div>

              <div>
                <label className="label-editorial">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  className="input-field"
                  placeholder="10-digit mobile number"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="label-editorial">Delivery Address *</label>
                <textarea
                  rows={2}
                  required
                  value={form.addressLine}
                  onChange={(e) => updateField('addressLine', e.target.value)}
                  className="input-field"
                  placeholder="House/Flat No., Street, Landmark"
                />
              </div>

              <div>
                <label className="label-editorial">City *</label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => updateField('city', e.target.value)}
                  className="input-field"
                  placeholder="City"
                />
              </div>

              <div>
                <label className="label-editorial">State *</label>
                <input
                  type="text"
                  required
                  value={form.state}
                  onChange={(e) => updateField('state', e.target.value)}
                  className="input-field"
                  placeholder="State"
                />
              </div>

              <div>
                <label className="label-editorial">PIN Code *</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={form.pinCode}
                  onChange={(e) => updateField('pinCode', e.target.value.replace(/\D/g, ''))}
                  className="input-field"
                  placeholder="6-digit PIN code"
                />
              </div>
            </div>
          </section>

          {/* Payment Method */}
          <section className="space-y-5">
            <h2 className="font-serif text-2xl text-obsidian pb-2 border-b border-beige-200">
              2. Payment Method
            </h2>

            <div className="space-y-3">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex items-start gap-4 p-4 border cursor-pointer transition-colors ${
                      active
                        ? 'border-obsidian bg-ivory'
                        : 'border-beige-200 bg-white hover:border-obsidian/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={opt.id}
                      checked={active}
                      onChange={() => setPaymentMethod(opt.id)}
                      className="mt-1 accent-obsidian"
                    />
                    <Icon className="w-5 h-5 text-obsidian shrink-0 mt-0.5" strokeWidth={1.5} />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-obsidian">{opt.title}</p>
                      <p className="text-xs text-neutral-500 mt-0.5 leading-relaxed">{opt.desc}</p>
                      {active && opt.id === 'UPI' && (
                        <input
                          type="text"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="Optional test UPI ID (e.g. success@razorpay)"
                          className="input-field py-2 text-xs mt-3"
                        />
                      )}
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex items-start gap-2.5 text-xs text-neutral-600 bg-beige-50 border border-beige-200 p-4">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <p>
                <strong>Payment Security Guarantee:</strong> STYLEHUB never collects or stores raw
                card numbers, CVV codes, or banking passwords. Online payments are processed via
                Razorpay test mode using verified gateway tokens.
              </p>
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5">
          <div className="bg-ivory border border-beige-200 p-6 sm:p-7 sticky top-24 space-y-5">
            <h2 className="font-serif text-2xl text-obsidian pb-3 border-b border-beige-200">
              Order Summary ({totals.itemCount})
            </h2>

            <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
              {items.map((item) => {
                const p = item.product;
                if (!p) return null;
                return (
                  <div key={item._id} className="flex gap-3">
                    <img
                      src={p.images?.[0]}
                      alt={p.name}
                      className="w-14 h-[72px] object-cover bg-white shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-obsidian line-clamp-1">{p.name}</p>
                      <p className="text-[11px] text-neutral-500">
                        {item.size} / {item.color} &bull; Qty {item.quantity}
                      </p>
                      <p className="text-xs font-semibold text-obsidian mt-1">
                        {formatCurrency(p.discountedPrice * item.quantity)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <dl className="space-y-2.5 text-sm pt-4 border-t border-beige-200">
              <div className="flex justify-between">
                <dt className="text-neutral-600">Subtotal</dt>
                <dd>{formatCurrency(totals.originalSubtotal)}</dd>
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
              <div className="flex justify-between pt-4 border-t border-beige-300 text-lg font-semibold text-obsidian">
                <dt>Final Amount</dt>
                <dd>{formatCurrency(totals.total)}</dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={placing}
              className="btn-primary w-full py-4 text-xs"
            >
              {placing
                ? 'Processing Order...'
                : paymentMethod === 'COD'
                  ? `Place Order (${formatCurrency(totals.total)})`
                  : `Pay ${formatCurrency(totals.total)} (Test Mode)`}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
};

export default CheckoutPage;
