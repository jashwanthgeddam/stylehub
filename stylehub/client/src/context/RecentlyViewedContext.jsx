import { createContext, useContext, useState, useCallback } from 'react';
import { readJSON, writeJSON } from '../utils/storage.js';

const RecentlyViewedContext = createContext(null);
const KEY = 'stylehub_recently_viewed';

export const RecentlyViewedProvider = ({ children }) => {
  const [recent, setRecent] = useState(() => readJSON(KEY, []));

  const addViewed = useCallback((product) => {
    if (!product?._id) return;
    setRecent((prev) => {
      const compact = {
        _id: product._id,
        slug: product.slug,
        name: product.name,
        brand: product.brand,
        images: product.images,
        originalPrice: product.originalPrice,
        discountedPrice: product.discountedPrice,
        discountPercent: product.discountPercent,
        rating: product.rating,
        numReviews: product.numReviews,
        sizes: product.sizes,
        colors: product.colors,
        categoryName: product.categoryName,
        gender: product.gender,
      };
      const filtered = prev.filter((p) => p._id !== product._id);
      const next = [compact, ...filtered].slice(0, 8);
      writeJSON(KEY, next);
      return next;
    });
  }, []);

  return (
    <RecentlyViewedContext.Provider value={{ recent, addViewed }}>
      {children}
    </RecentlyViewedContext.Provider>
  );
};

export const useRecentlyViewed = () => {
  const ctx = useContext(RecentlyViewedContext);
  if (!ctx) throw new Error('useRecentlyViewed must be used within RecentlyViewedProvider');
  return ctx;
};
