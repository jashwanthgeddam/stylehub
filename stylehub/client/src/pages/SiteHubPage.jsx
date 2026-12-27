import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  X,
  ShoppingBag,
  Heart,
  Package,
  User,
  ShieldCheck,
  LayoutDashboard,
  Shirt,
  Tag,
  HelpCircle,
  Mail,
  FileText,
  ArrowUpRight,
  Copy,
  Check,
  Sparkles,
  Flame,
  Award,
  Percent,
  Users,
  Compass,
  CreditCard,
  LogIn,
  UserPlus,
  KeyRound,
  Info,
  RotateCcw,
} from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useWishlist } from '../context/WishlistContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { NAV_CATEGORIES } from '../utils/format.js';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import ProductCard from '../components/product/ProductCard.jsx';
import QuickViewModal from '../components/product/QuickViewModal.jsx';
import Spinner from '../components/common/Spinner.jsx';

const DIRECTORY_GROUPS = [
  {
    id: 'shop',
    title: 'Shop & Collections',
    subtitle: 'Jump straight into curated departments and seasonal edits.',
    links: [
      { label: 'All Products', desc: 'Complete catalog with filters & sorting', to: '/products', icon: Shirt },
      { label: "Men's Collection", desc: 'T-shirts, shirts, denim, hoodies & jackets', to: '/products?gender=men', icon: Compass },
      { label: "Women's Collection", desc: 'Dresses, tops, kurtis, sarees & tailoring', to: '/products?gender=women', icon: Sparkles },
      { label: "Kids' Collection", desc: 'Organic cotton essentials & coordinated sets', to: '/products?gender=kids', icon: Shirt },
      { label: 'New Arrivals', desc: 'Freshly landed seasonal pieces', to: '/products?newArrival=true', icon: Sparkles },
      { label: 'Trending Now', desc: 'Most-viewed styles this week', to: '/products?trending=true', icon: Flame },
      { label: 'Best Sellers', desc: 'Top-rated community favorites', to: '/products?bestSeller=true&sort=best_selling', icon: Award },
      { label: 'Sale & Offers', desc: 'Markdowns & privilege coupon edits', to: '/products?sale=true', icon: Percent },
    ],
  },
  {
    id: 'shopping',
    title: 'Bag, Wishlist & Orders',
    subtitle: 'Manage your selected items and track deliveries effortlessly.',
    links: [
      { label: 'Shopping Bag', desc: 'Review items, sizes & apply promo codes', to: '/cart', icon: ShoppingBag },
      { label: 'Saved Wishlist', desc: 'Revisit pieces you saved for later', to: '/wishlist', icon: Heart },
      { label: 'Checkout', desc: 'Shipping details & secure test checkout', to: '/checkout', icon: CreditCard },
      { label: 'My Orders', desc: 'Live order tracking & return requests', to: '/orders', icon: Package },
    ],
  },
  {
    id: 'account',
    title: 'Account & Access',
    subtitle: 'Sign in, update saved addresses, or manage security settings.',
    links: [
      { label: 'My Profile', desc: 'Edit name, phone & default shipping address', to: '/profile', icon: User },
      { label: 'Sign In', desc: 'Email or mobile login with quick demo access', to: '/login', icon: LogIn },
      { label: 'Create Account', desc: 'Register for faster checkout & synced bag', to: '/register', icon: UserPlus },
      { label: 'Reset Password', desc: 'Recover access to your STYLEHUB account', to: '/forgot-password', icon: KeyRound },
    ],
  },
  {
    id: 'info',
    title: 'Client Care & Policies',
    subtitle: 'Support resources, sizing help, and store guidelines.',
    links: [
      { label: 'About STYLEHUB', desc: 'Our story, natural fabrics & craft pillars', to: '/about', icon: Info },
      { label: 'Contact Concierge', desc: 'Send a message directly to our support team', to: '/contact', icon: Mail },
      { label: 'FAQs', desc: 'Shipping, returns, sizing & payment answers', to: '/faq', icon: HelpCircle },
      { label: 'Return & Refund Policy', desc: '15-day hassle-free returns overview', to: '/return-policy', icon: RotateCcw },
      { label: 'Privacy Policy', desc: 'How your data and sessions are protected', to: '/privacy-policy', icon: ShieldCheck },
      { label: 'Terms & Conditions', desc: 'Store terms and service conditions', to: '/terms', icon: FileText },
    ],
  },
];

const ADMIN_LINKS = [
  { label: 'Admin Dashboard', desc: 'KPI metrics, revenue chart & low-stock alerts', to: '/admin', icon: LayoutDashboard },
  { label: 'Manage Products', desc: 'Add, edit, upload images & delete catalog items', to: '/admin/products', icon: Shirt },
  { label: 'Manage Orders', desc: 'Update delivery statuses & handle returns', to: '/admin/orders', icon: Package },
  { label: 'Customers', desc: 'Directory & individual order histories', to: '/admin/customers', icon: Users },
  { label: 'Contacts & Newsletter', desc: 'Support inquiries & email subscribers', to: '/admin/contacts', icon: Mail },
  { label: 'Offers & Coupons', desc: 'Manage promo codes & bulk category discounts', to: '/admin/offers', icon: Tag },
];

const PRODUCT_TABS = [
  { key: 'all', label: 'All Styles' },
  { key: 'men', label: 'Men' },
  { key: 'women', label: 'Women' },
  { key: 'kids', label: 'Kids' },
  { key: 'newArrival', label: 'New Arrivals' },
  { key: 'trending', label: 'Trending' },
  { key: 'bestSeller', label: 'Best Sellers' },
  { key: 'sale', label: 'On Sale' },
];

const SiteHubPage = () => {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { totals } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { toast } = useToast();

  const [products, setProducts] = useState([]);
  const [groupedCats, setGroupedCats] = useState(NAV_CATEGORIES);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [copiedCode, setCopiedCode] = useState(null);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [showAllProducts, setShowAllProducts] = useState(false);

  useEffect(() => {
    let active = true;
    const loadHubData = async () => {
      setLoading(true);
      const [prodRes, catRes, coupRes] = await Promise.allSettled([
        api.get('/products', { params: { limit: 48 } }),
        api.get('/categories'),
        api.get('/coupons/active'),
      ]);
      if (!active) return;
      if (prodRes.status === 'fulfilled') setProducts(prodRes.value.data.products || []);
      if (catRes.status === 'fulfilled' && catRes.value.data.grouped) {
        setGroupedCats(catRes.value.data.grouped);
      }
      if (coupRes.status === 'fulfilled') setCoupons(coupRes.value.data.coupons || []);
      setLoading(false);
    };
    loadHubData();
    return () => {
      active = false;
    };
  }, []);

  const counts = useMemo(
    () => ({
      total: products.length,
      men: products.filter((p) => p.gender === 'men').length,
      women: products.filter((p) => p.gender === 'women').length,
      kids: products.filter((p) => p.gender === 'kids').length,
      sale: products.filter((p) => p.isOnSale).length,
    }),
    [products]
  );

  const normalizedQuery = query.trim().toLowerCase();

  const filteredProducts = useMemo(() => {
    let list = products;
    if (activeTab === 'men' || activeTab === 'women' || activeTab === 'kids') {
      list = list.filter((p) => p.gender === activeTab);
    } else if (activeTab === 'newArrival') {
      list = list.filter((p) => p.isNewArrival);
    } else if (activeTab === 'trending') {
      list = list.filter((p) => p.isTrending);
    } else if (activeTab === 'bestSeller') {
      list = list.filter((p) => p.isBestSeller);
    } else if (activeTab === 'sale') {
      list = list.filter((p) => p.isOnSale);
    }
    if (normalizedQuery) {
      list = list.filter(
        (p) =>
          p.name?.toLowerCase().includes(normalizedQuery) ||
          p.brand?.toLowerCase().includes(normalizedQuery) ||
          p.categoryName?.toLowerCase().includes(normalizedQuery) ||
          p.gender?.toLowerCase().includes(normalizedQuery) ||
          (p.tags || []).some((t) => t.toLowerCase().includes(normalizedQuery))
      );
    }
    return list;
  }, [products, activeTab, normalizedQuery]);

  const matchingPages = useMemo(() => {
    if (!normalizedQuery) return [];
    const all = [
      ...DIRECTORY_GROUPS.flatMap((g) => g.links.map((l) => ({ ...l, group: g.title }))),
      ...ADMIN_LINKS.map((l) => ({ ...l, group: 'Admin Console' })),
    ];
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(normalizedQuery) ||
        item.desc.toLowerCase().includes(normalizedQuery) ||
        item.group.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const handleCopyCoupon = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    toast.success(`Coupon ${code} copied!`);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const visibleProducts = showAllProducts || normalizedQuery
    ? filteredProducts
    : filteredProducts.slice(0, 8);

  return (
    <div className="page-transition bg-white">
      {/* Editorial Hero Header + Universal Search */}
      <section className="bg-ivory border-b border-beige-200">
        <div className="container-editorial py-10 sm:py-14">
          <Breadcrumb items={[{ label: 'Website Hub' }]} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mt-6">
            <div className="lg:col-span-7 space-y-3">
              <p className="section-eyebrow">STYLEHUB Control Portal</p>
              <h1 className="font-serif text-4xl sm:text-5xl text-obsidian leading-tight">
                Access Everything in One Place
              </h1>
              <p className="text-sm sm:text-base text-neutral-600 max-w-2xl leading-relaxed">
                Navigate smoothly across all collections, categories, live product inventory,
                coupons, account pages, customer care, and the admin console.
              </p>
            </div>

            <div className="lg:col-span-5">
              <label htmlFor="hub-search" className="label-editorial">
                Instant Filter (Products, Categories &amp; Pages)
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="hub-search"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Try: Saree, Hoodie, Orders, Admin, Wishlist..."
                  className="input-field pl-11 pr-10 py-3.5 bg-white"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-obsidian"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Live Snapshot Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-10">
            {[
              { label: 'Total Products', value: counts.total, to: '/products' },
              { label: 'Men', value: counts.men, to: '/products?gender=men' },
              { label: 'Women', value: counts.women, to: '/products?gender=women' },
              { label: 'Kids', value: counts.kids, to: '/products?gender=kids' },
              { label: 'In Your Bag', value: totals.itemCount, to: '/cart' },
              { label: 'Wishlist', value: wishlistCount, to: '/wishlist' },
            ].map((tile) => (
              <Link
                key={tile.label}
                to={tile.to}
                className="group bg-white border border-beige-200 px-4 py-4 hover:border-obsidian transition-colors flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-[0.18em] text-neutral-500">
                    {tile.label}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-beige-500 group-hover:text-obsidian transition-colors" />
                </div>
                <p className="font-serif text-3xl text-obsidian mt-2">{tile.value}</p>
              </Link>
            ))}
          </div>

          {/* Matching Page Results when Searching */}
          {matchingPages.length > 0 && (
            <div className="mt-8 bg-white border border-beige-200 p-5">
              <p className="label-editorial mb-3">
                Matching Pages &amp; Sections ({matchingPages.length})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {matchingPages.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={`${item.group}-${item.to}`}
                      to={item.to}
                      className="flex items-center gap-3 p-3 border border-beige-100 hover:border-obsidian transition-colors"
                    >
                      <Icon className="w-4 h-4 text-obsidian shrink-0" strokeWidth={1.6} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-obsidian truncate">{item.label}</p>
                        <p className="text-[11px] text-neutral-500 truncate">{item.group}</p>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Live Interactive Product Explorer */}
      <section className="container-editorial py-14 sm:py-16 border-b border-beige-200">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <p className="section-eyebrow">Live Catalog</p>
            <h2 className="section-title">Quick Product Explorer</h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-obsidian border-b border-obsidian pb-1 hover:text-beige-700 hover:border-beige-700 self-start"
          >
            Open Advanced Filters <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Smooth Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-8">
          {PRODUCT_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setShowAllProducts(false);
              }}
              className={`px-4 py-2 text-[11px] uppercase tracking-[0.16em] font-medium border transition-colors ${
                activeTab === tab.key
                  ? 'bg-obsidian text-white border-obsidian'
                  : 'bg-white border-beige-200 text-obsidian hover:border-obsidian'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <Spinner label="Loading live catalog..." />
        ) : filteredProducts.length === 0 ? (
          <div className="bg-ivory border border-beige-200 py-14 text-center px-6">
            <p className="font-serif text-2xl text-obsidian mb-2">No products match your filter</p>
            <p className="text-sm text-neutral-500 mb-5">
              Clear your search or switch to &ldquo;All Styles&rdquo; to view the full catalog.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveTab('all');
              }}
              className="btn-outline"
            >
              Reset View
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>

            {!normalizedQuery && filteredProducts.length > 8 && (
              <div className="text-center mt-10">
                <button
                  type="button"
                  onClick={() => setShowAllProducts((v) => !v)}
                  className="btn-outline px-8 py-3"
                >
                  {showAllProducts
                    ? 'Show Fewer Products'
                    : `Show All ${filteredProducts.length} Matching Products`}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Live Category Matrix (All 19 Categories) */}
      <section className="bg-ivory border-b border-beige-200 py-14 sm:py-16">
        <div className="container-editorial">
          <div className="mb-9">
            <p className="section-eyebrow">Direct Category Access</p>
            <h2 className="section-title">Browse Every Category</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {['men', 'women', 'kids'].map((gender) => (
              <div key={gender} className="bg-white border border-beige-200 p-6 flex flex-col">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-beige-100">
                  <h3 className="font-serif text-2xl text-obsidian capitalize">{gender}</h3>
                  <Link
                    to={`/products?gender=${gender}`}
                    className="text-[11px] uppercase tracking-[0.16em] text-beige-700 hover:text-obsidian font-medium"
                  >
                    View All →
                  </Link>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(groupedCats[gender] || []).map((cat) => (
                    <Link
                      key={cat.slug}
                      to={`/products?gender=${gender}&category=${cat.slug}`}
                      className="px-3 py-1.5 text-xs bg-ivory border border-beige-200 text-obsidian hover:bg-obsidian hover:text-white hover:border-obsidian transition-colors"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Full Website Navigation Directory */}
      <section className="container-editorial py-14 sm:py-20 space-y-14">
        {DIRECTORY_GROUPS.map((group) => (
          <div key={group.id}>
            <div className="mb-6">
              <h2 className="font-serif text-2xl sm:text-3xl text-obsidian">{group.title}</h2>
              <p className="text-sm text-neutral-500 mt-1">{group.subtitle}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {group.links.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="group bg-white border border-beige-200 p-5 hover:border-obsidian hover:shadow-sm transition-all flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="w-10 h-10 bg-ivory border border-beige-200 flex items-center justify-center text-obsidian group-hover:bg-obsidian group-hover:text-white transition-colors">
                        <Icon className="w-4 h-4" strokeWidth={1.6} />
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-neutral-300 group-hover:text-obsidian transition-colors" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-obsidian mb-1">{item.label}</h3>
                      <p className="text-xs text-neutral-500 leading-relaxed">{item.desc}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {/* Admin Console Section */}
        <div className="bg-obsidian text-white p-6 sm:p-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-7 mb-7 border-b border-white/15">
            <div>
              <p className="text-[11px] uppercase tracking-[0.26em] text-beige-300 font-semibold mb-2">
                Store Management
              </p>
              <h2 className="font-serif text-3xl text-white">Admin Console Access</h2>
              <p className="text-sm text-neutral-300 mt-1">
                {isAdmin
                  ? `Signed in as ${user?.name}. All management tools are unlocked.`
                  : isAuthenticated
                    ? 'You are signed in as a customer. Sign in with an admin account to open these tools.'
                    : 'Sign in with your administrator account to manage inventory, orders, and offers.'}
              </p>
            </div>
            {!isAdmin && (
              <Link to="/login" className="btn-beige self-start whitespace-nowrap">
                Sign In as Admin <ArrowUpRight className="w-4 h-4" />
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ADMIN_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={isAdmin ? item.to : '/login'}
                  state={isAdmin ? undefined : { from: { pathname: item.to } }}
                  className="group bg-white/5 border border-white/15 p-5 hover:bg-white/10 hover:border-beige-300 transition-all flex items-start gap-4"
                >
                  <Icon className="w-5 h-5 text-beige-300 shrink-0 mt-0.5" strokeWidth={1.5} />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-white mb-1">{item.label}</h3>
                    <p className="text-xs text-neutral-300 leading-relaxed">{item.desc}</p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-white/40 group-hover:text-beige-200 shrink-0" />
                </Link>
              );
            })}
          </div>
        </div>

        {/* Active Coupons Bar */}
        {coupons.length > 0 && (
          <div>
            <div className="mb-6">
              <p className="section-eyebrow">Live Privilege Codes</p>
              <h2 className="font-serif text-2xl sm:text-3xl text-obsidian">Active Offers</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {coupons.map((c) => (
                <div
                  key={c.code}
                  className="bg-ivory border border-beige-200 p-5 flex flex-col justify-between gap-3"
                >
                  <div>
                    <p className="font-serif text-2xl text-obsidian tracking-wider">{c.code}</p>
                    <p className="text-xs text-neutral-600 mt-1">{c.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCoupon(c.code)}
                    className="inline-flex items-center justify-between px-3 py-2 bg-white border border-dashed border-obsidian/40 text-[11px] uppercase tracking-[0.16em] text-obsidian hover:border-obsidian transition-colors"
                  >
                    <span>{copiedCode === c.code ? 'Copied' : 'Copy Code'}</span>
                    {copiedCode === c.code ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};

export default SiteHubPage;
