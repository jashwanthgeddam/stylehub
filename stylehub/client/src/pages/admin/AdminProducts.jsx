import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, Upload, X } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client.js';
import { formatCurrency, NAV_CATEGORIES, ALL_SIZES } from '../../utils/format.js';
import { useToast } from '../../context/ToastContext.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import ConfirmModal from '../../components/common/ConfirmModal.jsx';

const EMPTY_FORM = {
  name: '',
  brand: 'STYLEHUB Atelier',
  gender: 'women',
  categorySlug: 'women-dresses',
  productType: '',
  description: '',
  originalPrice: '',
  discountedPrice: '',
  stock: 25,
  sizes: ['XS', 'S', 'M', 'L', 'XL'],
  colorsText: 'Black:#111111, Beige:#D6C7B2',
  images: [],
  imageUrlInput: '',
  isNewArrival: true,
  isTrending: false,
  isBestSeller: false,
  isOnSale: false,
};

const parseColors = (text) =>
  text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((pair) => {
      const [name, hex] = pair.split(':').map((s) => s.trim());
      return { name: name || 'Black', hex: hex || '#111111' };
    });

const AdminProducts = () => {
  const { toast } = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/products', {
        params: { limit: 48, includeInactive: 'true' },
      });
      setProducts(data.products || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name,
      brand: p.brand,
      gender: p.gender,
      categorySlug: p.categorySlug,
      productType: p.productType || '',
      description: p.description,
      originalPrice: p.originalPrice,
      discountedPrice: p.discountedPrice,
      stock: p.stock,
      sizes: p.sizes || ['S', 'M', 'L', 'XL'],
      colorsText: (p.colors || []).map((c) => `${c.name}:${c.hex}`).join(', '),
      images: p.images || [],
      imageUrlInput: '',
      isNewArrival: Boolean(p.isNewArrival),
      isTrending: Boolean(p.isTrending),
      isBestSeller: Boolean(p.isBestSeller),
      isOnSale: Boolean(p.isOnSale),
    });
    setModalOpen(true);
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('images', f));
      const { data } = await api.post('/products/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, images: [...prev.images, ...(data.urls || [])] }));
      toast.success('Image(s) uploaded.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const addImageUrl = () => {
    const url = form.imageUrlInput.trim();
    if (!url) return;
    setForm((prev) => ({ ...prev, images: [...prev.images, url], imageUrlInput: '' }));
  };

  const toggleSize = (s) => {
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.includes(s) ? prev.sizes.filter((x) => x !== s) : [...prev.sizes, s],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.images.length === 0) {
      toast.error('Please upload or add at least one product image URL.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        brand: form.brand,
        gender: form.gender,
        categorySlug: form.categorySlug,
        productType: form.productType,
        description: form.description,
        originalPrice: Number(form.originalPrice),
        discountedPrice: Number(form.discountedPrice || form.originalPrice),
        stock: Number(form.stock),
        sizes: form.sizes,
        colors: parseColors(form.colorsText),
        images: form.images,
        isNewArrival: form.isNewArrival,
        isTrending: form.isTrending,
        isBestSeller: form.isBestSeller,
        isOnSale: form.isOnSale,
      };
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        toast.success('Product updated.');
      } else {
        await api.post('/products', payload);
        toast.success('Product added to catalog.');
      }
      setModalOpen(false);
      loadProducts();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/products/${deleteTarget._id}`);
      toast.success('Product deleted.');
      setDeleteTarget(null);
      loadProducts();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6 page-transition">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-eyebrow">Catalog</p>
          <h1 className="font-serif text-3xl text-obsidian">Product Management</h1>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {loading ? (
        <Spinner label="Loading products..." />
      ) : (
        <div className="bg-white border border-beige-200 overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[780px]">
            <thead className="bg-ivory border-b border-beige-200 text-[10px] uppercase tracking-[0.16em] text-neutral-500">
              <tr>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Price</th>
                <th className="py-3 px-4">Stock</th>
                <th className="py-3 px-4">Flags</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige-100">
              {products.map((p) => (
                <tr key={p._id} className="hover:bg-ivory/50">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.images?.[0]}
                        alt={p.name}
                        className="w-11 h-14 object-cover bg-ivory shrink-0"
                      />
                      <div>
                        <p className="font-medium text-obsidian line-clamp-1">{p.name}</p>
                        <p className="text-[11px] text-neutral-500">{p.brand}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 capitalize text-xs text-neutral-600">
                    {p.gender} / {p.categoryName}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-obsidian">
                      {formatCurrency(p.discountedPrice)}
                    </span>
                    {p.originalPrice > p.discountedPrice && (
                      <span className="text-xs text-neutral-400 line-through ml-1.5">
                        {formatCurrency(p.originalPrice)}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-xs font-semibold ${
                        p.stock <= 10 ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {p.stock}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[10px] uppercase tracking-wider space-x-1">
                    {p.isNewArrival && <span className="px-1.5 py-0.5 bg-beige-100">New</span>}
                    {p.isTrending && <span className="px-1.5 py-0.5 bg-neutral-100">Trend</span>}
                    {p.isBestSeller && <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-800">Best</span>}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="p-2 text-obsidian hover:bg-beige-100 transition-colors"
                      aria-label="Edit product"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      className="p-2 text-rose-700 hover:bg-rose-50 transition-colors"
                      aria-label="Delete product"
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

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[85] bg-black/55 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 border border-beige-200 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between border-b border-beige-200 pb-4">
              <h2 className="font-serif text-2xl text-obsidian">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="label-editorial">Product Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="input-field"
                />
              </div>

              <div>
                <label className="label-editorial">Brand</label>
                <input
                  value={form.brand}
                  onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                  className="input-field"
                />
              </div>

              <div>
                <label className="label-editorial">Department *</label>
                <select
                  value={form.gender}
                  onChange={(e) => {
                    const g = e.target.value;
                    setForm((f) => ({
                      ...f,
                      gender: g,
                      categorySlug: NAV_CATEGORIES[g][0].slug,
                    }));
                  }}
                  className="input-field"
                >
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                  <option value="kids">Kids</option>
                </select>
              </div>

              <div>
                <label className="label-editorial">Category *</label>
                <select
                  value={form.categorySlug}
                  onChange={(e) => setForm((f) => ({ ...f, categorySlug: e.target.value }))}
                  className="input-field"
                >
                  {NAV_CATEGORIES[form.gender].map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label-editorial">Stock Quantity *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.stock}
                  onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                  className="input-field"
                />
              </div>

              <div>
                <label className="label-editorial">Original Price (₹) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.originalPrice}
                  onChange={(e) => setForm((f) => ({ ...f, originalPrice: e.target.value }))}
                  className="input-field"
                />
              </div>

              <div>
                <label className="label-editorial">Discounted Price (₹)</label>
                <input
                  type="number"
                  min="1"
                  value={form.discountedPrice}
                  onChange={(e) => setForm((f) => ({ ...f, discountedPrice: e.target.value }))}
                  className="input-field"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="label-editorial">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="input-field"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="label-editorial">Sizes</label>
                <div className="flex flex-wrap gap-2">
                  {ALL_SIZES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSize(s)}
                      className={`px-3.5 py-1.5 text-xs border ${
                        form.sizes.includes(s)
                          ? 'bg-obsidian text-white border-obsidian'
                          : 'border-neutral-300 text-neutral-600'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="label-editorial">Colors (Name:#Hex, comma-separated)</label>
                <input
                  value={form.colorsText}
                  onChange={(e) => setForm((f) => ({ ...f, colorsText: e.target.value }))}
                  className="input-field"
                />
              </div>

              {/* Image Upload & URL */}
              <div className="sm:col-span-2 space-y-3">
                <label className="label-editorial">Product Images *</label>
                <div className="flex flex-wrap gap-2">
                  <label className="btn-outline py-2 px-4 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    {uploading ? 'Uploading...' : 'Upload Files'}
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  <div className="flex flex-1 min-w-[220px] gap-2">
                    <input
                      type="url"
                      value={form.imageUrlInput}
                      onChange={(e) => setForm((f) => ({ ...f, imageUrlInput: e.target.value }))}
                      placeholder="Or paste image URL"
                      className="input-field py-2 text-xs flex-1"
                    />
                    <button type="button" onClick={addImageUrl} className="btn-outline py-2 px-4">
                      Add
                    </button>
                  </div>
                </div>
                {form.images.length > 0 && (
                  <div className="flex flex-wrap gap-2.5">
                    {form.images.map((url, idx) => (
                      <div key={idx} className="relative w-16 h-20 border border-beige-200 group">
                        <img src={url} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-rose-700 text-white flex items-center justify-center"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Flags */}
              <div className="sm:col-span-2 flex flex-wrap gap-5 pt-2">
                {[
                  ['isNewArrival', 'New Arrival'],
                  ['isTrending', 'Trending'],
                  ['isBestSeller', 'Best Seller'],
                  ['isOnSale', 'On Sale'],
                ].map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-2 text-xs text-obsidian cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form[key]}
                      onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.checked }))}
                      className="accent-obsidian"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-beige-200">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-outline py-2.5 px-5">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary py-2.5 px-6">
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Product?"
        message={`Permanently delete "${deleteTarget?.name}" and its reviews from STYLEHUB?`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default AdminProducts;
