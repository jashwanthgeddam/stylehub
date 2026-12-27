import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { getErrorMessage } from '../api/client.js';
import { readJSON, writeJSON } from '../utils/storage.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const WishlistContext = createContext(null);
const WISH_KEY = 'stylehub_guest_wishlist';

export const WishlistProvider = ({ children }) => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [products, setProducts] = useState(() => readJSON(WISH_KEY, []));

  useEffect(() => {
    if (!isAuthenticated) {
      writeJSON(WISH_KEY, products);
    }
  }, [products, isAuthenticated]);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    let active = true;

    const syncOrFetch = async () => {
      try {
        const guest = readJSON(WISH_KEY, []);
        if (guest.length > 0) {
          const { data } = await api.post('/wishlist/sync', {
            productIds: guest.map((p) => p._id),
          });
          if (active) {
            setProducts(data.products || []);
            localStorage.removeItem(WISH_KEY);
          }
        } else {
          const { data } = await api.get('/wishlist');
          if (active) setProducts(data.products || []);
        }
      } catch {
        // Ignore transient sync failure
      }
    };
    syncOrFetch();
    return () => {
      active = false;
    };
  }, [isAuthenticated, authLoading]);

  const isWishlisted = useCallback(
    (productId) => products.some((p) => p._id === productId),
    [products]
  );

  const toggleWishlist = useCallback(
    async (product) => {
      if (isAuthenticated) {
        try {
          const { data } = await api.post('/wishlist/toggle', { productId: product._id });
          setProducts(data.products || []);
          toast[data.added ? 'success' : 'info'](data.message);
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      } else {
        setProducts((prev) => {
          const exists = prev.some((p) => p._id === product._id);
          if (exists) {
            toast.info('Removed from wishlist.');
            return prev.filter((p) => p._id !== product._id);
          }
          toast.success('Saved to wishlist.');
          return [product, ...prev];
        });
      }
    },
    [isAuthenticated, toast]
  );

  const removeFromWishlist = useCallback(
    async (productId) => {
      if (isAuthenticated) {
        try {
          const { data } = await api.delete(`/wishlist/${productId}`);
          setProducts(data.products || []);
          toast.info('Removed from wishlist.');
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      } else {
        setProducts((prev) => prev.filter((p) => p._id !== productId));
        toast.info('Removed from wishlist.');
      }
    },
    [isAuthenticated, toast]
  );

  return (
    <WishlistContext.Provider
      value={{
        products,
        count: products.length,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
};
