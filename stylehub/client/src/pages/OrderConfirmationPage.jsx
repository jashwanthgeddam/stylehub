import { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { CheckCircle2, Package, ArrowRight } from 'lucide-react';
import api from '../api/client.js';
import { formatCurrency, formatDate } from '../utils/format.js';
import Spinner from '../components/common/Spinner.jsx';

const OrderConfirmationPage = () => {
  const { orderId } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);

  useEffect(() => {
    if (order) return;
    const load = async () => {
      try {
        const { data } = await api.get(`/orders/${orderId}`);
        setOrder(data.order);
      } catch {
        setOrder(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [order, orderId]);

  if (loading) return <Spinner fullScreen label="Confirming your order..." />;

  return (
    <div className="page-transition container-editorial py-16 sm:py-24 max-w-2xl">
      <div className="bg-ivory border border-beige-200 p-8 sm:p-12 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-obsidian text-white flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" strokeWidth={1.6} />
        </div>

        <div>
          <p className="section-eyebrow">Order Confirmed</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-obsidian mb-2">
            Thank You for Your Order
          </h1>
          <p className="text-sm text-neutral-600">
            Your STYLEHUB pieces are being prepared with care.
          </p>
        </div>

        <div className="bg-white border border-beige-200 p-5 text-left space-y-3 text-sm">
          <div className="flex justify-between items-center border-b border-beige-100 pb-3">
            <span className="text-neutral-500">Order ID</span>
            <span className="font-mono font-semibold text-obsidian">{order?.orderId || orderId}</span>
          </div>
          {order && (
            <>
              <div className="flex justify-between">
                <span className="text-neutral-500">Order Status</span>
                <span className="font-medium text-obsidian">{order.orderStatus}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Payment</span>
                <span className="font-medium text-obsidian">
                  {order.paymentMethod} ({order.paymentStatus})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Estimated Delivery</span>
                <span className="font-medium text-obsidian">
                  {formatDate(order.estimatedDelivery)}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-beige-100 text-base font-semibold text-obsidian">
                <span>Total Amount</span>
                <span>{formatCurrency(order.totalAmount)}</span>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link to="/orders" className="btn-primary">
            <Package className="w-4 h-4" /> Track My Orders
          </Link>
          <Link to="/products" className="btn-outline">
            Continue Shopping <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmationPage;
