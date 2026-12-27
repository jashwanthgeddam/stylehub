import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Phone, Mail, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

const LoginPage = () => {
  const [form, setForm] = useState({ phone: '', email: '', password: '' });
  const [loginMethod, setLoginMethod] = useState('email');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login, loginWithPhone } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data =
        loginMethod === 'phone'
          ? await loginWithPhone({ phone: form.phone, password: form.password })
          : await login({ email: form.email, password: form.password });
      toast.success(data.message);
      navigate(data.user.role === 'admin' && from === '/' ? '/admin' : from, {
        replace: true,
      });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (email, password) => {
    setLoginMethod('email');
    setForm((current) => ({ ...current, email, password }));
  };

  return (
    <div className="page-transition min-h-[78vh] flex items-center justify-center bg-ivory px-4 py-12 sm:py-16">
      <div className="w-full max-w-md bg-white border border-beige-200 p-7 sm:p-10 space-y-7 shadow-sm">
        <div className="text-center">
          <p className="section-eyebrow">Member Access</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-obsidian tracking-tight">
            Sign In
          </h1>
          <p className="text-sm text-neutral-500 mt-1.5">
            Access your orders, saved wishlist, and personalized recommendations.
          </p>
        </div>

        {/* Method Switcher */}
        <div className="grid grid-cols-2 border border-beige-200 bg-ivory p-1">
          <button
            type="button"
            onClick={() => setLoginMethod('email')}
            className={`inline-flex items-center justify-center gap-2 py-2 text-[11px] uppercase tracking-[0.16em] font-medium transition-colors ${
              loginMethod === 'email'
                ? 'bg-obsidian text-white'
                : 'text-neutral-600 hover:text-obsidian'
            }`}
          >
            <Mail className="w-3.5 h-3.5" /> Email
          </button>
          <button
            type="button"
            onClick={() => setLoginMethod('phone')}
            className={`inline-flex items-center justify-center gap-2 py-2 text-[11px] uppercase tracking-[0.16em] font-medium transition-colors ${
              loginMethod === 'phone'
                ? 'bg-obsidian text-white'
                : 'text-neutral-600 hover:text-obsidian'
            }`}
          >
            <Phone className="w-3.5 h-3.5" /> Mobile
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {loginMethod === 'phone' ? (
            <div>
              <label htmlFor="phone" className="label-editorial">
                Mobile Number
              </label>
              <input
                id="phone"
                type="tel"
                required
                autoComplete="tel"
                inputMode="tel"
                pattern="[+]?[0-9 ()-]{7,20}"
                value={form.phone}
                onChange={(e) => setForm((current) => ({ ...current, phone: e.target.value }))}
                className="input-field"
                placeholder="e.g. 9820123456"
              />
            </div>
          ) : (
            <div>
              <label htmlFor="email" className="label-editorial">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm((current) => ({ ...current, email: e.target.value }))}
                className="input-field"
                placeholder="you@example.com"
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="password" className="label-editorial mb-0">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-[11px] text-neutral-500 underline underline-offset-4 hover:text-obsidian"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={form.password}
                onChange={(e) => setForm((current) => ({ ...current, password: e.target.value }))}
                className="input-field pr-11"
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-obsidian"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 mt-2">
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {/* Quick Demo Access */}
        <div className="bg-ivory border border-beige-200 p-4 space-y-2.5">
          <p className="text-[10px] uppercase tracking-[0.2em] font-semibold text-beige-700 text-center">
            Quick Demo Access
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('customer@stylehub.com', 'Customer@123')}
              className="py-2 px-3 border border-neutral-300 bg-white text-[11px] uppercase tracking-wider text-obsidian hover:border-obsidian transition-colors"
            >
              Demo Customer
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@stylehub.com', 'Admin@12345')}
              className="py-2 px-3 border border-neutral-300 bg-white text-[11px] uppercase tracking-wider text-obsidian hover:border-obsidian transition-colors"
            >
              Demo Admin
            </button>
          </div>
        </div>

        <p className="text-sm text-center text-neutral-600">
          New to STYLEHUB?{' '}
          <Link to="/register" className="font-semibold text-obsidian underline underline-offset-4">
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
