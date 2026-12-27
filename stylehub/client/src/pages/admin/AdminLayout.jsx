import { useState } from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Shirt,
  ShoppingCart,
  Users,
  Tag,
  Mail,
  ArrowLeft,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

const NAV_ITEMS = [
  { to: '/admin', end: true, icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/products', icon: Shirt, label: 'Products' },
  { to: '/admin/orders', icon: ShoppingCart, label: 'Orders' },
  { to: '/admin/customers', icon: Users, label: 'Customers' },
  { to: '/admin/contacts', icon: Mail, label: 'Contact & Newsletter' },
  { to: '/admin/offers', icon: Tag, label: 'Offers & Coupons' },
];

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 text-xs uppercase tracking-[0.16em] font-medium transition-colors ${
      isActive
        ? 'bg-beige-200 text-obsidian'
        : 'text-beige-100/80 hover:bg-white/10 hover:text-white'
    }`;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-obsidian text-white">
      <div className="px-6 py-6 border-b border-white/10 flex items-center justify-between">
        <div>
          <Link to="/admin" className="font-serif text-xl tracking-[0.2em] block">
            STYLEHUB
          </Link>
          <span className="text-[10px] uppercase tracking-[0.24em] text-beige-300">
            Admin Console
          </span>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-beige-200"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 py-6 px-3 space-y-1">
        {NAV_ITEMS.map(({ to, end, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={linkClass}
          >
            <Icon className="w-4 h-4 shrink-0" strokeWidth={1.6} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2">
        <Link
          to="/"
          className="flex items-center gap-2.5 px-3 py-2 text-xs text-beige-200 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Storefront
        </Link>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-rose-300 hover:text-rose-200"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-ivory">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-[80] bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside className="w-64 h-full" onClick={(e) => e.stopPropagation()}>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-beige-200 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-40">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 -ml-2 text-obsidian"
            aria-label="Open admin menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <p className="text-xs uppercase tracking-[0.2em] text-neutral-500 hidden sm:block">
            STYLEHUB Management Suite
          </p>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs font-semibold text-obsidian">{user?.name}</p>
              <p className="text-[10px] uppercase tracking-wider text-beige-600">Administrator</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-obsidian text-white flex items-center justify-center text-xs font-serif">
              {(user?.name || 'A')[0]}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
