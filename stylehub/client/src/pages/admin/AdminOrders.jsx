import { useState, useEffect, useCallback } from 'react';
import api, { getErrorMessage } from '../../api/client.js';
import {
  formatCurrency,
  formatDate,
  ORDER_STATUS_STEPS,
  ORDER_STATUS_STYLES,
} from '../../utils/format.js';
import { useToast } from '../../context/ToastContext.jsx';
import Spinner from '../../components/common/Spinner.jsx';

const ALL_STATUSES = [...ORDER_STATUS_STEPS, 'Cancelled'];

const AdminOrders = () => {
  const { toast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [returnsOnly, setReturnsOnly] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/orders', {
        params: {
          ...(filterStatus ? { status: filterStatus } : {}),
          ...(returnsOnly ? { returnsOnly: 'true' } : {}),
        },
      });
      setOrders(data.orders || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filterStatus, returnsOnly, toast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (orderId, orderStatus) => {
    try {
      const { data } = await api.put(`/admin/orders/${orderId}/status`, { orderStatus });
      toast.success(data.message);
      loadOrders();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleReturnDecision = async (orderId, status) => {
    try {
      const { data } = await api.put(`/admin/orders/${orderId}/return`, { status });
      toast.success(data.message);
      loadOrders();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6 page-transition">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-eyebrow">Fulfillment</p>
          <h1 className="font-serif text-3xl text-obsidian">Order Management</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-obsidian bg-white border border-beige-200 px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={returnsOnly}
              onChange={(e) => setReturnsOnly(e.target.checked)}
              className="accent-obsidian"
            />
            Returns Only
          </label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input-field py-2 text-xs w-auto"
          >
            <option value="">All Statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading orders..." />
      ) : (
        <div className="bg-white border border-beige-200 overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[900px]">
            <thead className="bg-ivory border-b border-beige-200 text-[10px] uppercase tracking-[0.16em] text-neutral-500">
              <tr>
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Return Request</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige-100">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-neutral-500">
                    No orders match your filter.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o._id} className="hover:bg-ivory/40 align-top">
                    <td className="py-4 px-4">
                      <p className="font-mono text-xs font-semibold text-obsidian">{o.orderId}</p>
                      <p className="text-[11px] text-neutral-500">{formatDate(o.createdAt)}</p>
                    </td>
                    <td className="py-4 px-4">
                      <p className="font-medium text-obsidian">{o.user?.name || o.shippingAddress?.fullName}</p>
                      <p className="text-[11px] text-neutral-500">{o.shippingAddress?.city}</p>
                    </td>
                    <td className="py-4 px-4 text-xs text-neutral-600">
                      {o.items.length} item(s)
                    </td>
                    <td className="py-4 px-4">
                      <p className="font-semibold text-obsidian">{formatCurrency(o.totalAmount)}</p>
                      <p className="text-[10px] uppercase text-neutral-500">
                        {o.paymentMethod} • {o.paymentStatus}
                      </p>
                    </td>
                    <td className="py-4 px-4">
                      <select
                        value={o.orderStatus}
                        onChange={(e) => handleStatusChange(o._id, e.target.value)}
                        className={`text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1.5 border cursor-pointer focus:outline-none ${
                          ORDER_STATUS_STYLES[o.orderStatus]
                        }`}
                      >
                        {ALL_STATUSES.map((s) => (
                          <option key={s} value={s} className="bg-white text-obsidian">
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-4 px-4 text-xs">
                      {o.returnRequest?.requested ? (
                        <div className="space-y-1.5">
                          <span className="inline-block px-2 py-0.5 bg-amber-50 border border-amber-200 text-amber-900 font-semibold text-[10px] uppercase">
                            {o.returnRequest.status}
                          </span>
                          <p className="text-[11px] text-neutral-500 max-w-[180px]">
                            {o.returnRequest.reason}
                          </p>
                          {o.returnRequest.status === 'Requested' && (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleReturnDecision(o._id, 'Approved')}
                                className="text-[10px] uppercase font-semibold text-emerald-700 underline"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReturnDecision(o._id, 'Rejected')}
                                className="text-[10px] uppercase font-semibold text-rose-700 underline"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                          {o.returnRequest.status === 'Approved' && (
                            <button
                              type="button"
                              onClick={() => handleReturnDecision(o._id, 'Completed')}
                              className="text-[10px] uppercase font-semibold text-obsidian underline"
                            >
                              Mark Refunded
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-neutral-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminOrders;
