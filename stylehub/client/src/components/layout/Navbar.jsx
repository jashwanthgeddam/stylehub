import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  ChevronDown,
  LayoutDashboard,
  Package,
  LogOut,
} from 'lucide-react';
import { NAV_CATEGORIES } from '../../utils/format.js';
import { useCart } from '../../context/CartContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import SearchOverlay from './SearchOverlay.jsx';

const Navbar = () => {
  const { totals, setIsDrawerOpen } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const navLinkClass = ({ isActive }) =>
    `text-[11px] font-medium uppercase tracking-[0.2em] transition-colors py-1 border-b ${
      isActive
        ? 'text-obsidian border-obsidian'
        : 'text-neutral-700 border-transparent hover:text-obsidian hover:border-obsidian'
    }`;

  return (
    <>
      {/* Top Announcement Bar */}
      <div className="bg-obsidian text-beige-100 text-[10px] sm:text-[11px] tracking-[0.22em] uppercase text-center py-2 px-4">
        Complimentary Delivery on Orders Above ₹1,499 &nbsp;|&nbsp; Use Code{' '}
        <span className="font-semibold text-white">FIRST20</span> for 20% Off
      </div>

      <header
        className={`sticky top-0 z-50 w-full transition-all duration-300 border-b ${
          scrolled
            ? 'bg-white/95 backdrop-blur-md border-beige-200 shadow-sm'
            : 'bg-white border-beige-200/70'
        }`}
      >
        <div className="container-editorial h-16 sm:h-[72px] flex items-center justify-between gap-4">
          {/* Mobile menu toggle + Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 text-obsidian hover:opacity-70"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" strokeWidth={1.6} />
            </button>
            <Link
              to="/"
              className="font-serif text-xl sm:text-2xl font-semibold tracking-[0.2em] text-obsidian uppercase"
            >
              STYLEHUB
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/products" className={navLinkClass}>
              Shop All
            </NavLink>

            {['men', 'women', 'kids'].map((gender) => (
              <div
                key={gender}
                className="relative"
                onMouseEnter={() => setOpenDropdown(gender)}
                onMouseLeave={() => setOpenDropdown(null)}
              >
                <Link
                  to={`/products?gender=${gender}`}
                  className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-700 hover:text-obsidian transition-colors py-6"
                >
                  {gender}
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </Link>

                {openDropdown === gender && (
                  <div className="absolute left-1/2 -translate-x-1/2 top-full w-60 bg-white border border-beige-200 shadow-xl py-4 px-5 animate-fade-in">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-beige-600 mb-3 pb-2 border-b border-beige-100">
                      {gender}&apos;s Collection
                    </p>
                    <ul className="space-y-2">
                      {NAV_CATEGORIES[gender].map((cat) => (
                        <li key={cat.slug}>
                          <Link
                            to={`/products?gender=${gender}&category=${cat.slug}`}
                            onClick={() => setOpenDropdown(null)}
                            className="block text-sm text-neutral-700 hover:text-obsidian hover:translate-x-1 transition-all"
                          >
                            {cat.name}
                          </Link>
                        </li>
                      ))}
                      <li className="pt-2 border-t border-beige-100">
                        <Link
                          to={`/products?gender=${gender}`}
                          onClick={() => setOpenDropdown(null)}
                          className="text-[11px] uppercase tracking-[0.18em] font-semibold text-obsidian hover:text-beige-700"
                        >
                          Shop All {gender} →
                        </Link>
                      </li>
                    </ul>
                  </div>
                )}
              </div>
            ))}

            <NavLink to="/products?newArrival=true" className={navLinkClass}>
              New Arrivals
            </NavLink>
            <NavLink to="/products?sale=true" className={navLinkClass}>
              <span className="text-beige-700 font-semibold">Sale</span>
            </NavLink>
            <NavLink to="/hub" className={navLinkClass}>
              Hub
            </NavLink>
          </nav>

          {/* Right Action Icons */}
          <div className="flex items-center gap-2 sm:gap-3.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2 text-obsidian hover:text-beige-700 transition-colors"
              aria-label="Search products"
            >
              <Search className="w-[19px] h-[19px]" strokeWidth={1.6} />
            </button>

            <Link
              to="/wishlist"
              className="relative p-2 text-obsidian hover:text-beige-700 transition-colors"
              aria-label="Wishlist"
            >
              <Heart className="w-[19px] h-[19px]" strokeWidth={1.6} />
              {wishlistCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-beige-400 text-obsidian text-[10px] font-bold flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="relative p-2 text-obsidian hover:text-beige-700 transition-colors"
              aria-label="Shopping cart"
            >
              <ShoppingBag className="w-[19px] h-[19px]" strokeWidth={1.6} />
              {totals.itemCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-obsidian text-white text-[10px] font-semibold flex items-center justify-center">
                  {totals.itemCount}
                </span>
              )}
            </button>

            {/* User Account Menu */}
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => {
                  if (!isAuthenticated) {
                    navigate('/login');
                  } else {
                    setAccountOpen((v) => !v);
                  }
                }}
                className="p-2 text-obsidian hover:text-beige-700 transition-colors flex items-center gap-1.5"
                aria-label="User account"
              >
                <User className="w-[19px] h-[19px]" strokeWidth={1.6} />
                {isAuthenticated && (
                  <span className="hidden xl:inline text-[11px] font-medium uppercase tracking-[0.14em]">
                    {user?.name?.split(' ')[0]}
                  </span>
                )}
              </button>

              {isAuthenticated && accountOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-beige-200 shadow-xl py-2 animate-fade-in">
                  <div className="px-4 py-2.5 border-b border-beige-100">
                    <p className="text-sm font-medium text-obsidian truncate">{user?.name}</p>
                    <p className="text-xs text-neutral-500 truncate">{user?.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-neutral-700 hover:bg-ivory hover:text-obsidian"
                  >
                    <User className="w-4 h-4" strokeWidth={1.5} /> My Profile
                  </Link>
                  <Link
                    to="/orders"
                    onClick={() => setAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-neutral-700 hover:bg-ivory hover:text-obsidian"
                  >
                    <Package className="w-4 h-4" strokeWidth={1.5} /> My Orders
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-obsidian bg-beige-50 hover:bg-beige-100"
                    >
                      <LayoutDashboard className="w-4 h-4" strokeWidth={1.5} /> Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setAccountOpen(false);
                      navigate('/');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-rose-700 hover:bg-rose-50 border-t border-beige-100 mt-1"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.5} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[85] bg-black/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-80 max-w-[88vw] bg-white h-full overflow-y-auto flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-beige-200">
              <span className="font-serif text-xl font-semibold tracking-[0.2em]">STYLEHUB</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="p-6 space-y-6 flex-1">
              <div className="space-y-3 border-b border-beige-100 pb-5">
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  className="block text-sm uppercase tracking-[0.18em] font-medium"
                >
                  Home
                </Link>
                <Link
                  to="/products"
                  onClick={() => setMobileOpen(false)}
                  className="block text-sm uppercase tracking-[0.18em] font-medium"
                >
                  Shop All Products
                </Link>
                <Link
                  to="/products?newArrival=true"
                  onClick={() => setMobileOpen(false)}
                  className="block text-sm uppercase tracking-[0.18em] font-medium"
                >
                  New Arrivals
                </Link>
                <Link
                  to="/products?sale=true"
                  onClick={() => setMobileOpen(false)}
                  className="block text-sm uppercase tracking-[0.18em] font-semibold text-beige-700"
                >
                  Sale
                </Link>
              </div>

              {['men', 'women', 'kids'].map((gender) => (
                <div key={gender} className="space-y-2.5 border-b border-beige-100 pb-5">
                  <Link
                    to={`/products?gender=${gender}`}
                    onClick={() => setMobileOpen(false)}
                    className="block text-xs uppercase tracking-[0.22em] font-semibold text-obsidian"
                  >
                    {gender}
                  </Link>
                  <div className="grid grid-cols-2 gap-y-2 gap-x-3 pl-1">
                    {NAV_CATEGORIES[gender].map((cat) => (
                      <Link
                        key={cat.slug}
                        to={`/products?gender=${gender}&category=${cat.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className="text-xs text-neutral-600 hover:text-obsidian"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}

              <div className="space-y-2.5">
                <Link
                  to="/hub"
                  onClick={() => setMobileOpen(false)}
                  className="block text-sm uppercase tracking-[0.18em] font-medium"
                >
                  Website Hub
                </Link>
                <Link
                  to="/orders"
                  onClick={() => setMobileOpen(false)}
                  className="block text-sm text-neutral-700"
                >
                  My Orders
                </Link>
                <Link
                  to="/wishlist"
                  onClick={() => setMobileOpen(false)}
                  className="block text-sm text-neutral-700"
                >
                  Wishlist ({wishlistCount})
                </Link>
                <Link
                  to={isAuthenticated ? '/profile' : '/login'}
                  onClick={() => setMobileOpen(false)}
                  className="block text-sm text-neutral-700"
                >
                  {isAuthenticated ? 'My Account' : 'Sign In / Register'}
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="block text-sm font-semibold text-obsidian"
                  >
                    Admin Dashboard
                  </Link>
                )}
              </div>
            </nav>
          </aside>
        </div>
      )}

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
};

export default Navbar;
