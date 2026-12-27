import { useState, useEffect, useCallback } from 'react';
import { Trash2, Plus, Percent } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client.js';
import { formatDate, formatCurrency, NAV_CATEGORIES } from '../../utils/format.js';
import { useToast } from '../../context/ToastContext.jsx';
import Spinner from '../../components/common/Spinner.jsx';

const AdminOffers = () => {
  const { toast } = useToast();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: 15,
    minOrderAmount: 1000,
    maxDiscountAmount: 1000,
    expiresAt: new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10),
  });
  const [bulk, setBulk] = useState({
    gender: 'all',
    categorySlug: 'all',
    discountPercent: 20,
  });

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/coupons');
      setCoupons(data.coupons || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/coupons', {
        ...form,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount),
        maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : null,
      });
      toast.success(data.message);
      setForm({
        ...form,
        code: '',
        description: '',
      });
      loadCoupons();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleToggle = async (c) => {
    try {
      await api.put(`/coupons/${c._id}`, { isActive: !c.isActive });
      loadCoupons();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/coupons/${id}`);
      toast.info('Coupon deleted.');
      loadCoupons();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleBulkDiscount = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/admin/discounts/bulk', {
        gender: bulk.gender,
        categorySlug: bulk.categorySlug,
        discountPercent: Number(bulk.discountPercent),
      });
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const allCats = [...NAV_CATEGORIES.men, ...NAV_CATEGORIES.women, ...NAV_CATEGORIES.kids];

  return (
    <div className="space-y-8 page-transition">
      <div>
        <p className="section-eyebrow">Promotions</p>
        <h1 className="font-serif text-3xl text-obsidian">Offers &amp; Coupons</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Create Coupon */}
        <form
          onSubmit={handleCreate}
          className="lg:col-span-7 bg-white border border-beige-200 p-6 space-y-4"
        >
          <h2 className="font-serif text-xl text-obsidian flex items-center gap-2">
            <Plus className="w-4 h-4" /> Create Discount Coupon
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-editorial">Code *</label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="e.g. WINTER25"
                className="input-field uppercase"
              />
            </div>
            <div>
              <label className="label-editorial">Discount Type</label>
              <select
                value={form.discountType}
                onChange={(e) => setForm((f) => ({ ...f, discountType: e.target.value }))}
                className="input-field"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="label-editorial">Discount Value *</label>
              <input
                type="number"
                min="1"
                required
                value={form.discountValue}
                onChange={(e) => setForm((f) => ({ ...f, discountValue: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-editorial">Min Order (₹)</label>
              <input
                type="number"
                min="0"
                value={form.minOrderAmount}
                onChange={(e) => setForm((f) => ({ ...f, minOrderAmount: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-editorial">Max Discount (₹)</label>
              <input
                type="number"
                min="0"
                value={form.maxDiscountAmount}
                onChange={(e) => setForm((f) => ({ ...f, maxDiscountAmount: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-editorial">Expiry Date *</label>
              <input
                type="date"
                required
                value={form.expiresAt}
                onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-editorial">Description</label>
              <input
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="e.g. 25% off winter collection orders"
                className="input-field"
              />
            </div>
          </div>
          <button type="submit" className="btn-primary">
            Create Coupon
          </button>
        </form>

        {/* Bulk Product Discount */}
        <form
          onSubmit={handleBulkDiscount}
          className="lg:col-span-5 bg-white border border-beige-200 p-6 space-y-4 self-start"
        >
          <h2 className="font-serif text-xl text-obsidian flex items-center gap-2">
            <Percent className="w-4 h-4" /> Set Product Discounts
          </h2>
          <p className="text-xs text-neutral-500">
            Apply a seasonal percentage discount across a department or specific category.
          </p>
          <div>
            <label className="label-editorial">Department</label>
            <select
              value={bulk.gender}
              onChange={(e) => setBulk((b) => ({ ...b, gender: e.target.value }))}
              className="input-field"
            >
              <option value="all">All Departments</option>
              <option value="men">Men</option>
              <option value="women">Women</option>
              <option value="kids">Kids</option>
            </select>
          </div>
          <div>
            <label className="label-editorial">Category</label>
            <select
              value={bulk.categorySlug}
              onChange={(e) => setBulk((b) => ({ ...b, categorySlug: e.target.value }))}
              className="input-field"
            >
              <option value="all">All Categories</option>
              {allCats.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name} ({c.slug.split('-')[0]})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-editorial">Discount Percentage (%)</label>
            <input
              type="number"
              min="0"
              max="80"
              required
              value={bulk.discountPercent}
              onChange={(e) => setBulk((b) => ({ ...b, discountPercent: e.target.value }))}
              className="input-field"
            />
          </div>
          <button type="submit" className="btn-beige w-full">
            Apply Promotional Discount
          </button>
        </form>
      </div>

      {/* Coupons List */}
      {loading ? (
        <Spinner label="Loading coupons..." />
      ) : (
        <div className="bg-white border border-beige-200 overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[680px]">
            <thead className="bg-ivory border-b border-beige-200 text-[10px] uppercase tracking-[0.16em] text-neutral-500">
              <tr>
                <th className="py-3 px-5">Code</th>
                <th className="py-3 px-5">Offer</th>
                <th className="py-3 px-5">Min Order</th>
                <th className="py-3 px-5">Expires</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige-100">
              {coupons.map((c) => (
                <tr key={c._id} className="hover:bg-ivory/50">
                  <td className="py-3.5 px-5 font-mono font-semibold text-obsidian">{c.code}</td>
                  <td className="py-3.5 px-5 text-xs">
                    {c.discountType === 'percentage'
                      ? `${c.discountValue}% off`
                      : `${formatCurrency(c.discountValue)} flat off`}
                  </td>
                  <td className="py-3.5 px-5 text-xs">{formatCurrency(c.minOrderAmount)}</td>
                  <td className="py-3.5 px-5 text-xs text-neutral-500">{formatDate(c.expiresAt)}</td>
                  <td className="py-3.5 px-5">
                    <button
                      type="button"
                      onClick={() => handleToggle(c)}
                      className={`px-2.5 py-1 text-[10px] uppercase font-semibold border ${
                        c.isActive
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-neutral-100 text-neutral-500 border-neutral-300'
                      }`}
                    >
                      {c.isActive ? 'Active' : 'Paused'}
                    </button>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(c._id)}
                      className="p-2 text-rose-700 hover:bg-rose-50"
                      aria-label="Delete coupon"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminOffers;
