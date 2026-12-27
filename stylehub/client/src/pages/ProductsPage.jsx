import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, Search, AlertCircle } from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';
import { NAV_CATEGORIES, ALL_SIZES, formatCurrency } from '../utils/format.js';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import ProductCard from '../components/product/ProductCard.jsx';
import QuickViewModal from '../components/product/QuickViewModal.jsx';
import Spinner from '../components/common/Spinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest Arrivals' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'best_selling', label: 'Best Selling' },
  { value: 'rating', label: 'Customer Rating' },
];

const FilterPanel = ({
  gender,
  category,
  size,
  color,
  brand,
  minRating,
  maxPrice,
  activeCategoryList,
  facets,
  hasActiveFilters,
  searchParams,
  setSearchParams,
  updateParam,
  clearFilters,
}) => (
  <div className="space-y-7">
    {/* Department */}
    <div className="border-b border-beige-200 pb-6">
      <p className="label-editorial">Department</p>
      <div className="flex flex-wrap gap-2">
        {['', 'men', 'women', 'kids'].map((g) => (
          <button
            key={g || 'all'}
            type="button"
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              if (g) next.set('gender', g);
              else next.delete('gender');
              next.delete('category');
              next.delete('page');
              setSearchParams(next);
            }}
            className={`px-3 py-1.5 text-xs uppercase tracking-wider border transition-colors ${
              gender === g
                ? 'bg-obsidian text-white border-obsidian'
                : 'border-neutral-300 text-neutral-700 hover:border-obsidian'
            }`}
          >
            {g || 'All'}
          </button>
        ))}
      </div>
    </div>

    {/* Category */}
    <div className="border-b border-beige-200 pb-6">
      <p className="label-editorial">Category</p>
      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {activeCategoryList.map((cat) => (
          <label
            key={cat.slug}
            className="flex items-center gap-2.5 text-sm text-neutral-700 cursor-pointer hover:text-obsidian"
          >
            <input
              type="radio"
              name="category"
              checked={category === cat.slug}
              onChange={() => updateParam('category', category === cat.slug ? '' : cat.slug)}
              className="accent-obsidian"
            />
            <span>{cat.name}</span>
          </label>
        ))}
      </div>
    </div>

    {/* Price Range */}
    <div className="border-b border-beige-200 pb-6">
      <div className="flex items-center justify-between mb-2">
        <p className="label-editorial mb-0">Max Price</p>
        <span className="text-xs font-medium text-obsidian">
          {maxPrice ? formatCurrency(maxPrice) : 'Any'}
        </span>
      </div>
      <input
        type="range"
        min="500"
        max="8000"
        step="250"
        value={maxPrice || 8000}
        onChange={(e) =>
          updateParam('maxPrice', Number(e.target.value) >= 8000 ? '' : e.target.value)
        }
        className="w-full accent-obsidian cursor-pointer"
        aria-label="Maximum price"
      />
      <div className="flex justify-between text-[11px] text-neutral-400 mt-1">
        <span>₹500</span>
        <span>₹8,000+</span>
      </div>
    </div>

    {/* Size */}
    <div className="border-b border-beige-200 pb-6">
      <p className="label-editorial">Size</p>
      <div className="grid grid-cols-3 gap-2">
        {ALL_SIZES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => updateParam('size', size === s ? '' : s)}
            className={`py-2 text-xs font-medium border transition-colors ${
              size === s
                ? 'bg-obsidian text-white border-obsidian'
                : 'border-neutral-300 text-obsidian hover:border-obsidian'
            }`}
          >
            {s}
          </button>
        ))}
      </div>
    </div>

    {/* Brand */}
    {facets.brands.length > 0 && (
      <div className="border-b border-beige-200 pb-6">
        <p className="label-editorial">Brand</p>
        <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
          {facets.brands.map((b) => (
            <label
              key={b}
              className="flex items-center gap-2.5 text-sm text-neutral-700 cursor-pointer hover:text-obsidian"
            >
              <input
                type="radio"
                name="brand"
                checked={brand === b}
                onChange={() => updateParam('brand', brand === b ? '' : b)}
                className="accent-obsidian"
              />
              <span>{b}</span>
            </label>
          ))}
        </div>
      </div>
    )}

    {/* Color */}
    {facets.colors.length > 0 && (
      <div className="border-b border-beige-200 pb-6">
        <p className="label-editorial">Color</p>
        <select
          value={color}
          onChange={(e) => updateParam('color', e.target.value)}
          className="input-field py-2.5 text-xs"
          aria-label="Filter by color"
        >
          <option value="">All Colors</option>
          {facets.colors.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
    )}

    {/* Rating */}
    <div>
      <p className="label-editorial">Customer Rating</p>
      <div className="space-y-2">
        {[4, 3, 2].map((r) => (
          <label
            key={r}
            className="flex items-center gap-2.5 text-sm text-neutral-700 cursor-pointer hover:text-obsidian"
          >
            <input
              type="radio"
              name="rating"
              checked={minRating === String(r)}
              onChange={() => updateParam('minRating', minRating === String(r) ? '' : r)}
              className="accent-obsidian"
            />
            <span>{r}★ &amp; Above</span>
          </label>
        ))}
      </div>
    </div>

    {hasActiveFilters && (
      <button type="button" onClick={clearFilters} className="btn-outline w-full py-2.5">
        Reset All Filters
      </button>
    )}
  </div>
);

const ProductsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [facets, setFacets] = useState({ brands: [], colors: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const gender = searchParams.get('gender') || '';
  const category = searchParams.get('category') || '';
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'newest';
  const size = searchParams.get('size') || '';
  const color = searchParams.get('color') || '';
  const brand = searchParams.get('brand') || '';
  const minRating = searchParams.get('minRating') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sale = searchParams.get('sale') || '';
  const newArrival = searchParams.get('newArrival') || '';
  const trending = searchParams.get('trending') || '';
  const bestSeller = searchParams.get('bestSeller') || '';
  const page = Number(searchParams.get('page') || 1);

  const [inlineSearch, setInlineSearch] = useState(search);

  useEffect(() => {
    setInlineSearch(search);
  }, [search]);

  const updateParam = useCallback(
    (key, value) => {
      const next = new URLSearchParams(searchParams);
      if (value === '' || value === null || value === undefined) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
      if (key !== 'page') next.delete('page');
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const clearFilters = useCallback(() => {
    setInlineSearch('');
    setSearchParams({});
  }, [setSearchParams]);

  const handleInlineSearchSubmit = (e) => {
    e.preventDefault();
    updateParam('search', inlineSearch.trim());
  };

  useEffect(() => {
    let active = true;
    const fetchProducts = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const params = Object.fromEntries(searchParams.entries());
        params.limit = 12;
        const { data } = await api.get('/products', { params });
        if (active) {
          setProducts(data.products || []);
          setTotal(data.total || 0);
          setPages(data.pages || 1);
          setFacets(data.facets || { brands: [], colors: [] });
        }
      } catch (err) {
        if (active) {
          setProducts([]);
          setTotal(0);
          setPages(1);
          setLoadError(getErrorMessage(err));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchProducts();
    return () => {
      active = false;
    };
  }, [searchParams, retryCount]);

  const pageTitle = search
    ? `Search: "${search}"`
    : category
      ? category.replace(/^(men|women|kids)-/, '').replace(/-/g, ' ')
      : gender
        ? `${gender}'s Collection`
        : sale === 'true'
          ? 'Sale & Special Offers'
          : newArrival === 'true'
            ? 'New Arrivals'
            : trending === 'true'
              ? 'Trending Now'
              : bestSeller === 'true'
                ? 'Best Sellers'
                : 'All Collections';

  const activeCategoryList = gender
    ? NAV_CATEGORIES[gender] || []
    : [...NAV_CATEGORIES.men, ...NAV_CATEGORIES.women, ...NAV_CATEGORIES.kids];

  const activeChips = [
    gender && { key: 'gender', label: `Dept: ${gender}` },
    category && {
      key: 'category',
      label: category.replace(/^(men|women|kids)-/, '').replace(/-/g, ' '),
    },
    search && { key: 'search', label: `"${search}"` },
    size && { key: 'size', label: `Size: ${size}` },
    color && { key: 'color', label: color },
    brand && { key: 'brand', label: brand },
    minRating && { key: 'minRating', label: `${minRating}★ & up` },
    maxPrice && { key: 'maxPrice', label: `Under ${formatCurrency(maxPrice)}` },
    sale === 'true' && { key: 'sale', label: 'On Sale' },
    newArrival === 'true' && { key: 'newArrival', label: 'New Arrivals' },
    trending === 'true' && { key: 'trending', label: 'Trending' },
    bestSeller === 'true' && { key: 'bestSeller', label: 'Best Sellers' },
  ].filter(Boolean);

  const hasActiveFilters = activeChips.length > 0;

  const filterPanelProps = {
    gender,
    category,
    size,
    color,
    brand,
    minRating,
    maxPrice,
    activeCategoryList,
    facets,
    hasActiveFilters,
    searchParams,
    setSearchParams,
    updateParam,
    clearFilters,
  };

  return (
    <div className="page-transition container-editorial py-10 sm:py-14">
      <Breadcrumb
        items={[
          { label: 'Shop', to: '/products' },
          ...(gender ? [{ label: gender, to: `/products?gender=${gender}` }] : []),
          ...(category
            ? [{ label: category.replace(/^(men|women|kids)-/, '').replace(/-/g, ' ') }]
            : []),
        ]}
      />

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-beige-200 py-7 mb-8">
        <div>
          <h1 className="font-serif text-3xl sm:text-5xl text-obsidian capitalize">{pageTitle}</h1>
          <p className="text-xs uppercase tracking-[0.18em] text-neutral-500 mt-2">
            Showing {products.length} of {total} curated piece{total === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Quick Inline Search */}
          <form onSubmit={handleInlineSearchSubmit} className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={inlineSearch}
              onChange={(e) => setInlineSearch(e.target.value)}
              placeholder="Search in catalog..."
              aria-label="Search in catalog"
              className="input-field py-2.5 pl-9 pr-8 text-xs w-full sm:w-56"
            />
            {inlineSearch && (
              <button
                type="button"
                onClick={() => {
                  setInlineSearch('');
                  if (search) updateParam('search', '');
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-obsidian"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden btn-outline py-2.5 px-4"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
            {hasActiveFilters ? ` (${activeChips.length})` : ''}
          </button>

          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            aria-label="Sort products"
            className="input-field py-2.5 px-4 text-xs uppercase tracking-wider w-auto min-w-[190px]"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sort: {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Active Filter Chips */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 mb-7">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => updateParam(chip.key, '')}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-ivory border border-beige-200 text-xs text-obsidian hover:border-obsidian capitalize transition-colors"
            >
              <span>{chip.label}</span>
              <X className="w-3 h-3 opacity-60" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs underline underline-offset-4 text-neutral-500 hover:text-obsidian ml-2"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Desktop Filters */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24">
            <FilterPanel {...filterPanelProps} />
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <Spinner label="Loading collection..." />
          ) : loadError ? (
            <EmptyState
              icon={AlertCircle}
              title="We couldn't load the collection"
              description={`${loadError} Check your connection and try again.`}
              actionLabel="Try Again"
              onAction={() => setRetryCount((count) => count + 1)}
            />
          ) : products.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching styles found"
              description="Try clearing a filter or broadening your search to explore more pieces from STYLEHUB."
              actionLabel="Clear Filters"
              onAction={clearFilters}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-6">
                {products.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    onQuickView={setQuickViewProduct}
                  />
                ))}
              </div>

              {/* Pagination */}
              {pages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-14 pt-8 border-t border-beige-200">
                  {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => updateParam('page', p)}
                      className={`w-10 h-10 text-xs font-medium border transition-colors ${
                        p === page
                          ? 'bg-obsidian text-white border-obsidian'
                          : 'border-neutral-300 text-obsidian hover:border-obsidian'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-[85] bg-black/50 backdrop-blur-[2px] flex justify-end lg:hidden"
          onClick={() => setMobileFilterOpen(false)}
        >
          <aside
            className="w-80 max-w-[90vw] bg-white h-full flex flex-col shadow-2xl animate-slide-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-beige-200">
              <h3 className="font-serif text-xl text-obsidian">Filters</h3>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <FilterPanel {...filterPanelProps} />
            </div>
            <div className="p-4 border-t border-beige-200 bg-ivory">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="btn-primary w-full py-3"
              >
                View {total} Style{total === 1 ? '' : 's'}
              </button>
            </div>
          </aside>
        </div>
      )}

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};

export default ProductsPage;
