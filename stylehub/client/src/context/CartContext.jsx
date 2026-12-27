import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import api, { getErrorMessage } from '../api/client.js';
import { readJSON, writeJSON } from '../utils/storage.js';
import { getDeliveryCharge } from '../utils/format.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const CartContext = createContext(null);
const CART_KEY = 'stylehub_guest_cart';
const COUPON_KEY = 'stylehub_coupon';

export const CartProvider = ({ children }) => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { toast } = useToast();

  const [items, setItems] = useState(() => readJSON(CART_KEY, []));
  const [coupon, setCoupon] = useState(() => readJSON(COUPON_KEY, null));
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // Save guest cart & coupon across refreshes
  useEffect(() => {
    if (!isAuthenticated) {
      writeJSON(CART_KEY, items);
    }
  }, [items, isAuthenticated]);

  useEffect(() => {
    writeJSON(COUPON_KEY, coupon);
  }, [coupon]);

  // Sync guest cart to MongoDB when authenticated
  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    let active = true;

    const syncOrFetch = async () => {
      try {
        const guest = readJSON(CART_KEY, []);
        if (guest.length > 0) {
          const payload = guest.map((i) => ({
            productId: i.product?._id,
            quantity: i.quantity,
            size: i.size,
            color: i.color,
          }));
          const { data } = await api.post('/cart/sync', { items: payload });
          if (active) {
            setItems(data.items || []);
            localStorage.removeItem(CART_KEY);
          }
        } else {
          const { data } = await api.get('/cart');
          if (active) setItems(data.items || []);
        }
      } catch {
        // Keep local state on transient error
      }
    };

    syncOrFetch();
    return () => {
      active = false;
    };
  }, [isAuthenticated, authLoading]);

  const addToCart = useCallback(
    async (product, { size, color, quantity = 1, openDrawer = true } = {}) => {
      const selectedSize = size || product.sizes?.[0] || 'M';
      const selectedColor = color || product.colors?.[0]?.name || 'Black';
      const qty = Math.max(1, Math.min(20, Number(quantity) || 1));

      if (isAuthenticated) {
        setBusy(true);
        try {
          const { data } = await api.post('/cart', {
            productId: product._id,
            size: selectedSize,
            color: selectedColor,
            quantity: qty,
          });
          setItems(data.items || []);
          toast.success(`${product.name} added to your bag.`);
          if (openDrawer) setIsDrawerOpen(true);
        } catch (err) {
          toast.error(getErrorMessage(err));
        } finally {
          setBusy(false);
        }
      } else {
        setItems((prev) => {
          const idx = prev.findIndex(
            (i) =>
              i.product?._id === product._id &&
              i.size === selectedSize &&
              i.color === selectedColor
          );
          if (idx > -1) {
            const copy = [...prev];
            copy[idx] = {
              ...copy[idx],
              quantity: Math.min(20, copy[idx].quantity + qty),
            };
            return copy;
          }
          return [
            ...prev,
            {
              _id: `local-${product._id}-${selectedSize}-${selectedColor}`,
              product,
              quantity: qty,
              size: selectedSize,
              color: selectedColor,
            },
          ];
        });
        toast.success(`${product.name} added to your bag.`);
        if (openDrawer) setIsDrawerOpen(true);
      }
    },
    [isAuthenticated, toast]
  );

  const updateCartItem = useCallback(
    async (itemId, updates) => {
      if (isAuthenticated) {
        try {
          const { data } = await api.put(`/cart/${itemId}`, updates);
          setItems(data.items || []);
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      } else {
        setItems((prev) =>
          prev
            .map((item) => (item._id === itemId ? { ...item, ...updates } : item))
            .filter((item) => item.quantity > 0)
        );
      }
    },
    [isAuthenticated, toast]
  );

  const removeFromCart = useCallback(
    async (itemId) => {
      if (isAuthenticated) {
        try {
          const { data } = await api.delete(`/cart/${itemId}`);
          setItems(data.items || []);
          toast.info('Removed item from bag.');
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      } else {
        setItems((prev) => prev.filter((item) => item._id !== itemId));
        toast.info('Removed item from bag.');
      }
    },
    [isAuthenticated, toast]
  );

  const clearCart = useCallback(async () => {
    setItems([]);
    setCoupon(null);
    localStorage.removeItem(CART_KEY);
    localStorage.removeItem(COUPON_KEY);
    if (isAuthenticated) {
      try {
        await api.delete('/cart');
      } catch {
        // Ignore
      }
    }
  }, [isAuthenticated]);

  const totals = useMemo(() => {
    let originalSubtotal = 0;
    let discountedSubtotal = 0;
    let itemCount = 0;

    items.forEach((item) => {
      const p = item.product;
      if (!p) return;
      const qty = Number(item.quantity) || 1;
      originalSubtotal += (p.originalPrice || p.discountedPrice || 0) * qty;
      discountedSubtotal += (p.discountedPrice || p.originalPrice || 0) * qty;
      itemCount += qty;
    });

    const productDiscount = Math.max(0, originalSubtotal - discountedSubtotal);
    const couponDiscount = coupon
      ? Math.min(discountedSubtotal, Number(coupon.discount) || 0)
      : 0;
    const afterDiscount = Math.max(0, discountedSubtotal - couponDiscount);
    const deliveryCharge = getDeliveryCharge(afterDiscount);
    const total = afterDiscount + deliveryCharge;

    return {
      itemCount,
      originalSubtotal,
      discountedSubtotal,
      productDiscount,
      couponDiscount,
      deliveryCharge,
      total,
    };
  }, [items, coupon]);

  return (
    <CartContext.Provider
      value={{
        items,
        coupon,
        setCoupon,
        totals,
        busy,
        isDrawerOpen,
        setIsDrawerOpen,
        addToCart,
        updateCartItem,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
