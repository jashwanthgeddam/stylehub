import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';
import HeroSection from '../components/home/HeroSection.jsx';
import EditorialCollections from '../components/home/EditorialCollections.jsx';
import OffersSection from '../components/home/OffersSection.jsx';
import TestimonialsSection from '../components/home/TestimonialsSection.jsx';
import NewsletterSection from '../components/home/NewsletterSection.jsx';
import ProductCard from '../components/product/ProductCard.jsx';
import QuickViewModal from '../components/product/QuickViewModal.jsx';
import Spinner from '../components/common/Spinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { useRecentlyViewed } from '../context/RecentlyViewedContext.jsx';

const ProductShelf = ({ eyebrow, title, products, viewAllTo, onQuickView, bg = 'bg-white' }) => {
  if (!products?.length) return null;
  return (
    <section className={`${bg} py-16 sm:py-20`}>
      <div className="container-editorial">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="section-eyebrow">{eyebrow}</p>
            <h2 className="section-title">{title}</h2>
          </div>
          {viewAllTo && (
            <Link
              to={viewAllTo}
              className="text-xs uppercase tracking-[0.2em] text-obsidian border-b border-obsidian pb-1 hover:text-beige-700 hover:border-beige-700 transition-colors self-start"
            >
              View All
            </Link>
          )}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6">
          {products.slice(0, 4).map((product) => (
            <ProductCard key={product._id} product={product} onQuickView={onQuickView} />
          ))}
        </div>
      </div>
    </section>
  );
};

const QUICK_CATEGORIES = [
  { label: 'Men Shirts', to: '/products?gender=men&category=men-shirts' },
  { label: 'Men T-shirts', to: '/products?gender=men&category=men-t-shirts' },
  { label: 'Hoodies', to: '/products?gender=men&category=men-hoodies' },
  { label: 'Jackets', to: '/products?gender=men&category=men-jackets' },
  { label: 'Dresses', to: '/products?gender=women&category=women-dresses' },
  { label: 'Kurtis', to: '/products?gender=women&category=women-kurtis' },
  { label: 'Sarees', to: '/products?gender=women&category=women-sarees' },
  { label: 'Western Wear', to: '/products?gender=women&category=women-western-wear' },
  { label: 'Kids Sets', to: '/products?gender=kids&category=kids-sets' },
  { label: 'Sale', to: '/products?sale=true' },
];

const HomePage = () => {
  const [data, setData] = useState({
    newArrivals: [],
    trending: [],
    bestSellers: [],
    coupons: [],
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const { recent } = useRecentlyViewed();

  useEffect(() => {
    let active = true;
    const loadHome = async () => {
      setLoading(true);
      setLoadError('');
      const [newResult, trendResult, bestResult, couponResult] = await Promise.allSettled([
        api.get('/products', { params: { newArrival: 'true', limit: 4 } }),
        api.get('/products', { params: { trending: 'true', limit: 4 } }),
        api.get('/products', { params: { bestSeller: 'true', limit: 4 } }),
        api.get('/coupons/active'),
      ]);
      if (active) {
        const productResults = [newResult, trendResult, bestResult];
        const failedProductResult = productResults.find((result) => result.status === 'rejected');
        setData({
          newArrivals: newResult.status === 'fulfilled' ? newResult.value.data.products || [] : [],
          trending: trendResult.status === 'fulfilled' ? trendResult.value.data.products || [] : [],
          bestSellers: bestResult.status === 'fulfilled' ? bestResult.value.data.products || [] : [],
          coupons: couponResult.status === 'fulfilled' ? couponResult.value.data.coupons || [] : [],
        });
        if (failedProductResult) {
          setLoadError(
            productResults.every((result) => result.status === 'rejected')
              ? getErrorMessage(failedProductResult.reason)
              : 'Some product collections could not be loaded.'
          );
        }
      }
      if (active) setLoading(false);
    };
    loadHome();
    return () => {
      active = false;
    };
  }, [retryCount]);

  return (
    <div className="page-transition">
      <HeroSection />

      {/* Quick Category Browse Strip */}
      <nav
        aria-label="Quick category browse"
        className="bg-ivory border-b border-beige-200 overflow-x-auto"
      >
        <div className="container-editorial py-4 flex items-center gap-2.5 min-w-max">
          <span className="text-[10px] uppercase tracking-[0.22em] text-beige-600 font-semibold mr-2">
            Browse:
          </span>
          {QUICK_CATEGORIES.map((cat) => (
            <Link
              key={cat.label}
              to={cat.to}
              className={`px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] border transition-colors whitespace-nowrap ${
                cat.label === 'Sale'
                  ? 'border-obsidian bg-obsidian text-white hover:bg-charcoal'
                  : 'border-beige-200 bg-white text-obsidian hover:border-obsidian'
              }`}
            >
              {cat.label}
            </Link>
          ))}
        </div>
      </nav>

      {loading ? (
        <Spinner label="Curating collections..." />
      ) : (
        <>
          {loadError && (
            <div className="container-editorial pt-8">
              <EmptyState
                icon={AlertCircle}
                title="Product collections need attention"
                description={`${loadError} Try again to reconnect to the catalog.`}
                actionLabel="Reload Products"
                onAction={() => setRetryCount((count) => count + 1)}
              />
            </div>
          )}

          {!loadError &&
            !data.newArrivals.length &&
            !data.trending.length &&
            !data.bestSellers.length && (
              <div className="container-editorial pt-8">
                <EmptyState
                  icon={AlertCircle}
                  title="Our collection is being prepared"
                  description="There are no products available yet. Please check back soon."
                  actionLabel="Explore the Shop"
                  actionTo="/products"
                />
              </div>
            )}

          <ProductShelf
            eyebrow="Just Landed"
            title="New Arrivals"
            products={data.newArrivals}
            viewAllTo="/products?newArrival=true"
            onQuickView={setQuickViewProduct}
          />

          <EditorialCollections />

          <ProductShelf
            eyebrow="Most Coveted"
            title="Trending Products"
            products={data.trending}
            viewAllTo="/products?trending=true"
            onQuickView={setQuickViewProduct}
            bg="bg-ivory border-y border-beige-200/70"
          />

          <ProductShelf
            eyebrow="Signature Staples"
            title="Best Sellers"
            products={data.bestSellers}
            viewAllTo="/products?bestSeller=true&sort=best_selling"
            onQuickView={setQuickViewProduct}
          />

          <OffersSection coupons={data.coupons} />

          {recent.length > 0 && (
            <ProductShelf
              eyebrow="Your History"
              title="Recently Viewed"
              products={recent}
              onQuickView={setQuickViewProduct}
            />
          )}

          <TestimonialsSection />
          <NewsletterSection />
        </>
      )}

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};

export default HomePage;
