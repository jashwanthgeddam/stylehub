import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Compass,
  X,
  Shirt,
  ShoppingBag,
  Heart,
  Package,
  User,
  LayoutDashboard,
  Tag,
  HelpCircle,
  Mail,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';

const QuickAccessDock = () => {
  const [open, setOpen] = useState(false);
  const { isAuthenticated, isAdmin } = useAuth();
  const { totals, setIsDrawerOpen } = useCart();
  const { count: wishlistCount } = useWishlist();
  const location = useLocation();
  const panelRef = useRef(null);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.altKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    const onClickOutside = (e) => {
      if (open && panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [open]);

  const items = [
    { label: 'All Products', to: '/products', icon: Shirt },
    { label: 'Sale & Offers', to: '/products?sale=true', icon: Tag },
    { label: `Wishlist (${wishlistCount})`, to: '/wishlist', icon: Heart },
    { label: 'My Orders', to: '/orders', icon: Package },
    { label: isAuthenticated ? 'My Profile' : 'Sign In', to: isAuthenticated ? '/profile' : '/login', icon: User },
    { label: 'Contact Us', to: '/contact', icon: Mail },
    { label: 'FAQs', to: '/faq', icon: HelpCircle },
    ...(isAdmin ? [{ label: 'Admin Console', to: '/admin', icon: LayoutDashboard }] : []),
  ];

  return (
    <div ref={panelRef} className="fixed bottom-5 left-5 z-[60]">
      {open && (
        <div
          role="dialog"
          aria-label="Quick Access Menu"
          className="mb-3 w-72 bg-white border border-beige-200 shadow-2xl animate-fade-in overflow-hidden"
        >
          <div className="bg-obsidian text-white px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-beige-300">STYLEHUB</p>
              <p className="font-serif text-base">Quick Access</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-beige-200 hover:text-white"
              aria-label="Close quick access"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-2.5 grid grid-cols-2 gap-1.5">
            {items.map(({ label, to, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex items-center gap-2 px-3 py-2.5 text-xs text-obsidian bg-ivory/70 border border-beige-100 hover:border-obsidian hover:bg-white transition-colors"
              >
                <Icon className="w-3.5 h-3.5 shrink-0 text-beige-700" strokeWidth={1.6} />
                <span className="truncate">{label}</span>
              </Link>
            ))}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setIsDrawerOpen(true);
              }}
              className="flex items-center gap-2 px-3 py-2.5 text-xs text-obsidian bg-ivory/70 border border-beige-100 hover:border-obsidian hover:bg-white transition-colors text-left"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0 text-beige-700" strokeWidth={1.6} />
              <span className="truncate">Bag ({totals.itemCount})</span>
            </button>
          </div>

          <Link
            to="/hub"
            className="flex items-center justify-between px-4 py-3 bg-beige-100 border-t border-beige-200 text-[11px] uppercase tracking-[0.18em] font-semibold text-obsidian hover:bg-beige-200 transition-colors"
          >
            <span>Open Full Website Hub</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        title="Quick Access Hub (Alt+H)"
        className="inline-flex items-center gap-2 bg-obsidian text-white px-4 py-2.5 text-[11px] uppercase tracking-[0.18em] font-medium shadow-xl border border-white/15 hover:bg-charcoal transition-all active:scale-95"
      >
        {open ? <X className="w-4 h-4" /> : <Compass className="w-4 h-4 text-beige-300" />}
        <span>{open ? 'Close' : 'Quick Hub'}</span>
      </button>
    </div>
  );
};

export default QuickAccessDock;
