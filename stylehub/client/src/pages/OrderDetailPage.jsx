import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Check, XCircle, RotateCcw, MapPin, CreditCard } from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';
import {
  formatCurrency,
  formatDate,
  ORDER_STATUS_STEPS,
  ORDER_STATUS_STYLES,
} from '../utils/format.js';
import { useToast } from '../context/ToastContext.jsx';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import Spinner from '../components/common/Spinner.jsx';
import ConfirmModal from '../components/common/ConfirmModal.jsx';

const OrderDetailPage = () => {
  const { id } = useParams();
  const { toast } = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [reason, setReason] = useState('');

  const loadOrder = useCallback(async () => {
    try {
      const { data } = await api.get(`/orders/${id}`);
      setOrder(data.order);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancel = async () => {
    try {
      const { data } = await api.put(`/orders/${order._id}/cancel`, {
        reason: 'Cancelled by customer from order page',
      });
      setOrder(data.order);
      setCancelOpen(false);
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put(`/orders/${order._id}/return`, { reason });
      setOrder(data.order);
      setReturnOpen(false);
      setReason('');
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <Spinner fullScreen label="Loading order details..." />;
  if (!order) {
    return (
      <div className="container-editorial py-20 text-center">
        <h1 className="font-serif text-3xl text-obsidian mb-4">Order Not Found</h1>
        <Link to="/orders" className="btn-primary">
          Back to Orders
        </Link>
      </div>
    );
  }

  const currentStepIdx = ORDER_STATUS_STEPS.indexOf(order.orderStatus);
  const canCancel = ['Order Placed', 'Confirmed', 'Packed'].includes(order.orderStatus);
  const canReturn = order.orderStatus === 'Delivered' && !order.returnRequest?.requested;

  return (
    <div className="page-transition container-editorial py-10 sm:py-14 space-y-10">
      <Breadcrumb items={[{ label: 'My Orders', to: '/orders' }, { label: order.orderId }]} />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-beige-200 pb-6">
        <div>
          <p className="section-eyebrow">Order Tracking</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-obsidian font-mono">
            {order.orderId}
          </h1>
          <p className="text-xs text-neutral-500 mt-1.5">
            Placed on {formatDate(order.createdAt)} &bull; Estimated Delivery:{' '}
            {formatDate(order.estimatedDelivery)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`px-4 py-2 text-xs uppercase tracking-[0.16em] font-semibold border ${
              ORDER_STATUS_STYLES[order.orderStatus]
            }`}
          >
            {order.orderStatus}
          </span>
          {canCancel && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="btn-outline border-rose-700 text-rose-700 hover:bg-rose-700 hover:text-white py-2 px-4"
            >
              <XCircle className="w-4 h-4" /> Cancel Order
            </button>
          )}
          {canReturn && (
            <button
              type="button"
              onClick={() => setReturnOpen(true)}
              className="btn-outline py-2 px-4"
            >
              <RotateCcw className="w-4 h-4" /> Request Return
            </button>
          )}
        </div>
      </div>

      {/* Live Order Tracking Progress */}
      {order.orderStatus !== 'Cancelled' ? (
        <div className="bg-ivory border border-beige-200 p-6 sm:p-8 overflow-x-auto">
          <div className="min-w-[580px] flex items-center justify-between relative">
            <div className="absolute left-4 right-4 top-4 h-0.5 bg-beige-200" />
            <div
              className="absolute left-4 top-4 h-0.5 bg-obsidian transition-all duration-700"
              style={{
                width: `${
                  currentStepIdx <= 0
                    ? 0
                    : (currentStepIdx / (ORDER_STATUS_STEPS.length - 1)) * 94
                }%`,
              }}
            />
            {ORDER_STATUS_STEPS.map((step, idx) => {
              const completed = idx <= currentStepIdx;
              return (
                <div key={step} className="relative z-10 flex flex-col items-center gap-2.5 w-24">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                      completed
                        ? 'bg-obsidian border-obsidian text-white'
                        : 'bg-white border-beige-300 text-beige-400'
                    }`}
                  >
                    {completed ? <Check className="w-4 h-4" /> : <span className="text-xs">{idx + 1}</span>}
                  </div>
                  <span
                    className={`text-[10px] uppercase tracking-[0.12em] text-center leading-tight ${
                      completed ? 'font-semibold text-obsidian' : 'text-neutral-400'
                    }`}
                  >
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-rose-50 border border-rose-200 p-5 text-sm text-rose-800">
          This order was cancelled. {order.cancellation?.reason && `Reason: ${order.cancellation.reason}`}
        </div>
      )}

      {order.returnRequest?.requested && (
        <div className="bg-amber-50 border border-amber-200 p-5 text-sm text-amber-900">
          <strong>Return Status: {order.returnRequest.status}</strong> — {order.returnRequest.reason}
        </div>
      )}

      {/* Items + Shipping + Payment */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-4">
          <h2 className="font-serif text-2xl text-obsidian pb-2 border-b border-beige-200">
            Items ({order.items.length})
          </h2>
          {order.items.map((item, idx) => (
            <div key={idx} className="flex gap-4 pb-4 border-b border-beige-100">
              <Link to={`/product/${item.slug}`} className="w-20 h-24 bg-ivory shrink-0 overflow-hidden">
                <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
              </Link>
              <div className="flex-1">
                <Link
                  to={`/product/${item.slug}`}
                  className="text-sm font-medium text-obsidian hover:text-beige-700"
                >
                  {item.name}
                </Link>
                <p className="text-xs text-neutral-500 mt-1">
                  Size: {item.size} &bull; Color: {item.color} &bull; Qty: {item.quantity}
                </p>
                <p className="text-sm font-semibold text-obsidian mt-2">
                  {formatCurrency(item.price * item.quantity)}
                </p>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-ivory border border-beige-200 p-5 space-y-2 text-sm">
            <h3 className="label-editorial flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5" /> Delivery Address
            </h3>
            <p className="font-semibold text-obsidian">{order.shippingAddress.fullName}</p>
            <p className="text-neutral-600">{order.shippingAddress.addressLine}</p>
            <p className="text-neutral-600">
              {order.shippingAddress.city}, {order.shippingAddress.state} —{' '}
              {order.shippingAddress.pinCode}
            </p>
            <p className="text-neutral-500 text-xs pt-1">{order.shippingAddress.phone}</p>
          </div>

          <div className="bg-ivory border border-beige-200 p-5 space-y-2.5 text-sm">
            <h3 className="label-editorial flex items-center gap-2">
              <CreditCard className="w-3.5 h-3.5" /> Payment Summary
            </h3>
            <div className="flex justify-between">
              <span className="text-neutral-600">Method</span>
              <span className="font-medium text-obsidian">{order.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-600">Status</span>
              <span className="font-medium text-obsidian">{order.paymentStatus}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-beige-200">
              <span className="text-neutral-600">Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            {order.productDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Product Discount</span>
                <span>-{formatCurrency(order.productDiscount)}</span>
              </div>
            )}
            {order.couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Coupon ({order.couponCode})</span>
                <span>-{formatCurrency(order.couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-neutral-600">Delivery</span>
              <span>
                {order.deliveryCharge === 0 ? 'FREE' : formatCurrency(order.deliveryCharge)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-beige-300 font-semibold text-base text-obsidian">
              <span>Total</span>
              <span>{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Cancel Confirm Modal */}
      <ConfirmModal
        open={cancelOpen}
        title="Cancel this order?"
        message="This will cancel your order and restock the items. Any prepaid test payment will be marked as refunded."
        confirmLabel="Yes, Cancel Order"
        destructive
        onConfirm={handleCancel}
        onClose={() => setCancelOpen(false)}
      />

      {/* Return Modal */}
      {returnOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setReturnOpen(false)}
        >
          <form
            onSubmit={handleReturnSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md p-7 border border-beige-200 shadow-2xl space-y-4"
          >
            <h3 className="font-serif text-2xl text-obsidian">Request Return</h3>
            <p className="text-xs text-neutral-500">
              Let us know why you'd like to return this delivered order.
            </p>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Size too large, prefer another color..."
              className="input-field"
            />
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setReturnOpen(false)} className="btn-outline py-2 px-4">
                Cancel
              </button>
              <button type="submit" className="btn-primary py-2 px-4">
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default OrderDetailPage;
