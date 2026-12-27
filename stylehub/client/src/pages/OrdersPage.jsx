import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, ChevronRight } from 'lucide-react';
import api from '../api/client.js';
import { formatCurrency, formatDate, ORDER_STATUS_STYLES } from '../utils/format.js';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import Spinner from '../components/common/Spinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/orders/my');
        setOrders(data.orders || []);
      } catch {
        setOrders([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <Spinner fullScreen label="Loading your orders..." />;

  return (
    <div className="page-transition container-editorial py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'My Orders' }]} />

      <div className="border-b border-beige-200 py-6 mb-10">
        <h1 className="font-serif text-3xl sm:text-4xl text-obsidian">Order History</h1>
        <p className="text-xs uppercase tracking-[0.18em] text-neutral-500 mt-1.5">
          Track deliveries, view receipts, or manage returns
        </p>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No orders yet"
          description="When you place an order, you'll be able to track every step of its journey right here."
          actionLabel="Start Shopping"
          actionTo="/products"
        />
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <div
              key={order._id}
              className="bg-white border border-beige-200 hover:border-obsidian transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 bg-ivory border-b border-beige-200 text-xs">
                <div className="flex flex-wrap items-center gap-6">
                  <div>
                    <span className="text-neutral-500 block uppercase tracking-wider text-[10px]">
                      Order ID
                    </span>
                    <span className="font-mono font-semibold text-obsidian">{order.orderId}</span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block uppercase tracking-wider text-[10px]">
                      Placed On
                    </span>
                    <span className="text-obsidian font-medium">{formatDate(order.createdAt)}</span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block uppercase tracking-wider text-[10px]">
                      Total
                    </span>
                    <span className="text-obsidian font-semibold">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`px-3 py-1 text-[10px] uppercase tracking-[0.14em] font-semibold border ${
                      ORDER_STATUS_STYLES[order.orderStatus] || 'bg-neutral-100 text-neutral-700'
                    }`}
                  >
                    {order.orderStatus}
                  </span>
                  {order.returnRequest?.requested && (
                    <span className="px-2.5 py-1 text-[10px] uppercase tracking-wider font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                      Return: {order.returnRequest.status}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 overflow-x-auto">
                  {order.items.slice(0, 4).map((item, i) => (
                    <div key={i} className="flex items-center gap-3 pr-4 shrink-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-14 h-[72px] object-cover bg-ivory"
                      />
                      <div className="max-w-[160px]">
                        <p className="text-xs font-medium text-obsidian line-clamp-1">{item.name}</p>
                        <p className="text-[11px] text-neutral-500">
                          {item.size} &bull; Qty {item.quantity}
                        </p>
                      </div>
                    </div>
                  ))}
                  {order.items.length > 4 && (
                    <span className="text-xs text-neutral-500">
                      +{order.items.length - 4} more
                    </span>
                  )}
                </div>

                <Link
                  to={`/orders/${order._id}`}
                  className="btn-outline py-2.5 px-5 whitespace-nowrap self-start sm:self-center"
                >
                  View &amp; Track <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrdersPage;
