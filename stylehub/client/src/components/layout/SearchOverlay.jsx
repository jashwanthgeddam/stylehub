import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight, TrendingUp } from 'lucide-react';
import api from '../../api/client.js';
import { formatCurrency } from '../../utils/format.js';

const POPULAR_SEARCHES = ['Linen Shirt', 'Saree', 'Hoodie', 'Midi Dress', 'Kurti', 'Blazer'];

const SearchOverlay = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ products: [], categories: [], brands: [] });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
      setResults({ products: [], categories: [], brands: [] });
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const requestIdRef = useRef(0);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      requestIdRef.current += 1;
      setResults({ products: [], categories: [], brands: [] });
      setLoading(false);
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    const controller = new AbortController();
    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/products/suggestions', {
          params: { q: trimmed },
          signal: controller.signal,
        });
        if (!cancelled && requestIdRef.current === requestId) {
          setResults(data);
        }
      } catch (err) {
        if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError' || cancelled) {
          return;
        }
        if (requestIdRef.current === requestId) {
          setResults({ products: [], categories: [], brands: [] });
        }
      } finally {
        if (!cancelled && requestIdRef.current === requestId) {
          setLoading(false);
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    onClose();
    navigate(`/products?search=${encodeURIComponent(trimmed)}`);
  };

  const hasResults =
    results.products.length > 0 || results.categories.length > 0 || results.brands.length > 0;

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search STYLEHUB"
    >
      <div
        className="bg-white w-full border-b border-beige-200 shadow-2xl animate-slide-down"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="container-editorial py-6 sm:py-8">
          <form onSubmit={handleSubmit} className="flex items-center gap-4 border-b-2 border-obsidian pb-3">
            <Search className="w-5 h-5 text-obsidian shrink-0" strokeWidth={1.6} />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products, categories, brands, or styles..."
              className="flex-1 bg-transparent text-base sm:text-xl font-serif text-obsidian placeholder:text-neutral-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-xs uppercase tracking-widest text-neutral-500 hover:text-obsidian"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-obsidian hover:opacity-60 transition-opacity"
              aria-label="Close search"
            >
              <X className="w-6 h-6" strokeWidth={1.5} />
            </button>
          </form>

          {/* Popular or Suggestions */}
          <div className="pt-6 pb-2 max-h-[65vh] overflow-y-auto">
            {!query.trim() ? (
              <div>
                <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-neutral-500 mb-4">
                  <TrendingUp className="w-3.5 h-3.5" /> Popular Searches
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {POPULAR_SEARCHES.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate(`/products?search=${encodeURIComponent(term)}`);
                      }}
                      className="px-4 py-2 text-xs bg-ivory border border-beige-200 text-obsidian hover:bg-obsidian hover:text-white hover:border-obsidian transition-colors"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            ) : loading ? (
              <p className="text-xs uppercase tracking-[0.2em] text-neutral-400 py-8 text-center">
                Searching catalog...
              </p>
            ) : !hasResults ? (
              <div className="py-10 text-center">
                <p className="font-serif text-2xl text-obsidian mb-1">
                  No results found for &ldquo;{query}&rdquo;
                </p>
                <p className="text-sm text-neutral-500 mb-5">
                  Try checking your spelling or searching for a broader category like &ldquo;Shirts&rdquo;, &ldquo;Dresses&rdquo;, or &ldquo;Jeans&rdquo;.
                </p>
                <Link
                  to="/products"
                  onClick={onClose}
                  className="btn-outline py-2.5 px-5"
                >
                  Browse All Products
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                <div className="space-y-6">
                  {results.categories.length > 0 && (
                    <div>
                      <p className="label-editorial">Categories</p>
                      <ul className="space-y-2">
                        {results.categories.map((cat) => (
                          <li key={cat._id}>
                            <Link
                              to={`/products?gender=${cat.gender}&category=${cat.slug}`}
                              onClick={onClose}
                              className="text-sm text-obsidian hover:text-beige-700 capitalize flex items-center justify-between"
                            >
                              <span>
                                {cat.gender} / {cat.name}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 opacity-50" />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {results.brands.length > 0 && (
                    <div>
                      <p className="label-editorial">Brands</p>
                      <ul className="space-y-2">
                        {results.brands.map((brand) => (
                          <li key={brand}>
                            <Link
                              to={`/products?brand=${encodeURIComponent(brand)}`}
                              onClick={onClose}
                              className="text-sm text-obsidian hover:text-beige-700"
                            >
                              {brand}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="md:col-span-3">
                  <div className="flex items-center justify-between mb-4">
                    <p className="label-editorial mb-0">Matching Pieces</p>
                    <button
                      type="button"
                      onClick={handleSubmit}
                      className="text-xs uppercase tracking-[0.16em] text-obsidian hover:text-beige-700 inline-flex items-center gap-1"
                    >
                      View all results <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {results.products.map((prod) => (
                      <Link
                        key={prod._id}
                        to={`/product/${prod.slug}`}
                        onClick={onClose}
                        className="group flex flex-col bg-ivory/60 hover:bg-ivory transition-colors"
                      >
                        <div className="aspect-[3/4] overflow-hidden bg-beige-100">
                          <img
                            src={prod.images?.[0]}
                            alt={prod.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                        <div className="p-2.5">
                          <p className="text-[10px] uppercase tracking-widest text-beige-600">
                            {prod.brand}
                          </p>
                          <p className="text-xs font-medium text-obsidian line-clamp-1">
                            {prod.name}
                          </p>
                          <p className="text-xs font-semibold text-obsidian mt-0.5">
                            {formatCurrency(prod.discountedPrice)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SearchOverlay;
