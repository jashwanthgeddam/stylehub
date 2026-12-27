import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, ShoppingBag, Users, Shirt, AlertTriangle } from 'lucide-react';
import api from '../../api/client.js';
import { formatCurrency, formatDate, ORDER_STATUS_STYLES } from '../../utils/format.js';
import Spinner from '../../components/common/Spinner.jsx';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data: res } = await api.get('/admin/stats');
        setData(res);
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <Spinner label="Loading analytics..." />;
  if (!data) {
    return (
      <p className="text-sm text-rose-700 py-8">
        Could not load dashboard metrics. Ensure the backend API and MongoDB are running.
      </p>
    );
  }

  const { stats, recentOrders, statusBreakdown, lowStockProducts, monthlySales } = data;
  const maxSales = Math.max(1, ...monthlySales.map((m) => m.sales));

  const kpis = [
    { label: 'Total Sales', value: formatCurrency(stats.totalSales), icon: IndianRupee },
    { label: 'Total Orders', value: stats.totalOrders, icon: ShoppingBag },
    { label: 'Total Customers', value: stats.totalCustomers, icon: Users },
    { label: 'Total Products', value: stats.totalProducts, icon: Shirt },
  ];

  return (
    <div className="space-y-8 page-transition">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-eyebrow">Overview</p>
          <h1 className="font-serif text-3xl text-obsidian">Dashboard</h1>
        </div>
        {stats.pendingReturns > 0 && (
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200 px-4 py-2 text-xs font-medium text-amber-900"
          >
            <AlertTriangle className="w-4 h-4" />
            {stats.pendingReturns} Pending Return Request(s)
          </Link>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {kpis.map(({ label, value, icon: Icon }) => (
          <div key={label} className="bg-white border border-beige-200 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.18em] text-neutral-500 font-medium">
                {label}
              </span>
              <Icon className="w-4 h-4 text-beige-600" strokeWidth={1.6} />
            </div>
            <p className="font-serif text-2xl sm:text-3xl text-obsidian font-medium">{value}</p>
          </div>
        ))}
      </div>

      {/* Sales Chart & Status Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-beige-200 p-6">
          <h2 className="font-serif text-xl text-obsidian mb-6">Monthly Revenue</h2>
          {monthlySales.length === 0 ? (
            <p className="text-sm text-neutral-500 py-10 text-center">No sales recorded yet.</p>
          ) : (
            <div className="flex items-end gap-4 h-52 pt-4 border-b border-beige-200">
              {monthlySales.map((m) => (
                <div
                  key={`${m._id.year}-${m._id.month}`}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                >
                  <span className="text-[10px] text-neutral-500">
                    {formatCurrency(m.sales)}
                  </span>
                  <div
                    className="w-full max-w-[56px] bg-obsidian transition-all duration-500 hover:bg-beige-600"
                    style={{ height: `${Math.max(8, (m.sales / maxSales) * 100)}%` }}
                  />
                  <span className="text-[11px] uppercase tracking-wider text-obsidian pb-2">
                    {MONTH_NAMES[m._id.month - 1]}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-beige-200 p-6 space-y-5">
          <h2 className="font-serif text-xl text-obsidian">Order Status Summary</h2>
          <div className="space-y-3">
            {statusBreakdown.map((s) => (
              <div key={s._id} className="flex items-center justify-between text-sm">
                <span
                  className={`px-2.5 py-1 text-[10px] uppercase tracking-wider font-semibold border ${
                    ORDER_STATUS_STYLES[s._id] || 'bg-neutral-100 text-neutral-700'
                  }`}
                >
                  {s._id}
                </span>
                <span className="font-semibold text-obsidian">{s.count}</span>
              </div>
            ))}
          </div>

          {lowStockProducts.length > 0 && (
            <div className="pt-4 border-t border-beige-200">
              <h3 className="label-editorial">Low Stock Alerts</h3>
              <ul className="space-y-2 text-xs">
                {lowStockProducts.map((p) => (
                  <li key={p._id} className="flex justify-between gap-2">
                    <span className="text-obsidian line-clamp-1">{p.name}</span>
                    <span className="text-rose-700 font-semibold shrink-0">{p.stock} left</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white border border-beige-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-beige-200 flex items-center justify-between">
          <h2 className="font-serif text-xl text-obsidian">Recent Orders</h2>
          <Link
            to="/admin/orders"
            className="text-xs uppercase tracking-[0.16em] text-obsidian hover:text-beige-700 underline underline-offset-4"
          >
            Manage All
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-ivory border-b border-beige-200 text-[10px] uppercase tracking-[0.16em] text-neutral-500">
              <tr>
                <th className="py-3 px-5">Order ID</th>
                <th className="py-3 px-5">Customer</th>
                <th className="py-3 px-5">Date</th>
                <th className="py-3 px-5">Payment</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige-100">
              {recentOrders.map((o) => (
                <tr key={o._id} className="hover:bg-ivory/60">
                  <td className="py-3.5 px-5 font-mono text-xs font-semibold">{o.orderId}</td>
                  <td className="py-3.5 px-5">{o.user?.name || o.shippingAddress?.fullName}</td>
                  <td className="py-3.5 px-5 text-neutral-500">{formatDate(o.createdAt)}</td>
                  <td className="py-3.5 px-5 text-xs">
                    {o.paymentMethod} ({o.paymentStatus})
                  </td>
                  <td className="py-3.5 px-5">
                    <span
                      className={`px-2.5 py-0.5 text-[10px] uppercase tracking-wider font-semibold border ${
                        ORDER_STATUS_STYLES[o.orderStatus]
                      }`}
                    >
                      {o.orderStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right font-semibold">
                    {formatCurrency(o.totalAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
