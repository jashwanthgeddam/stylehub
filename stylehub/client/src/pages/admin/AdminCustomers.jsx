import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import api from '../../api/client.js';
import { formatCurrency, formatDate, ORDER_STATUS_STYLES } from '../../utils/format.js';
import Spinner from '../../components/common/Spinner.jsx';

const AdminCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/admin/customers');
        setCustomers(data.customers || []);
      } catch {
        setCustomers([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const viewHistory = async (customer) => {
    setSelectedCustomer(customer);
    setLoadingHistory(true);
    try {
      const { data } = await api.get(`/admin/customers/${customer._id}/orders`);
      setHistory(data.orders || []);
    } catch {
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  return (
    <div className="space-y-6 page-transition">
      <div>
        <p className="section-eyebrow">Audience</p>
        <h1 className="font-serif text-3xl text-obsidian">Customer Management</h1>
      </div>

      {loading ? (
        <Spinner label="Loading customers..." />
      ) : (
        <div className="bg-white border border-beige-200 overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[700px]">
            <thead className="bg-ivory border-b border-beige-200 text-[10px] uppercase tracking-[0.16em] text-neutral-500">
              <tr>
                <th className="py-3 px-5">Customer</th>
                <th className="py-3 px-5">Joined</th>
                <th className="py-3 px-5">Orders</th>
                <th className="py-3 px-5">Total Spent</th>
                <th className="py-3 px-5 text-right">History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige-100">
              {customers.map((c) => (
                <tr key={c._id} className="hover:bg-ivory/50">
                  <td className="py-3.5 px-5">
                    <p className="font-medium text-obsidian">{c.name}</p>
                    <p className="text-xs text-neutral-500">{c.email}</p>
                  </td>
                  <td className="py-3.5 px-5 text-neutral-500">{formatDate(c.createdAt)}</td>
                  <td className="py-3.5 px-5 font-medium">{c.orderCount}</td>
                  <td className="py-3.5 px-5 font-semibold text-obsidian">
                    {formatCurrency(c.totalSpent)}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => viewHistory(c)}
                      className="btn-outline py-1.5 px-3.5 text-[10px]"
                    >
                      View Orders
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedCustomer && (
        <div
          className="fixed inset-0 z-[85] bg-black/50 flex justify-end"
          onClick={() => setSelectedCustomer(null)}
        >
          <aside
            className="w-full max-w-md bg-white h-full overflow-y-auto p-6 shadow-2xl animate-slide-left space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-beige-200 pb-4">
              <div>
                <h2 className="font-serif text-2xl text-obsidian">{selectedCustomer.name}</h2>
                <p className="text-xs text-neutral-500">{selectedCustomer.email}</p>
              </div>
              <button type="button" onClick={() => setSelectedCustomer(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingHistory ? (
              <Spinner label="Fetching orders..." />
            ) : history.length === 0 ? (
              <p className="text-sm text-neutral-500">This customer has not placed any orders yet.</p>
            ) : (
              <div className="space-y-4">
                {history.map((o) => (
                  <div key={o._id} className="border border-beige-200 p-4 space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-mono font-semibold text-obsidian">{o.orderId}</span>
                      <span
                        className={`px-2 py-0.5 text-[10px] uppercase font-semibold border ${
                          ORDER_STATUS_STYLES[o.orderStatus]
                        }`}
                      >
                        {o.orderStatus}
                      </span>
                    </div>
                    <p className="text-neutral-500">
                      {formatDate(o.createdAt)} &bull; {o.items.length} item(s)
                    </p>
                    <p className="font-semibold text-obsidian text-sm">
                      {formatCurrency(o.totalAmount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};

export default AdminCustomers;
