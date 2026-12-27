import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Truck, RotateCcw } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';

const Footer = () => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/contact/newsletter', { email: email.trim() });
      toast.success(data.message);
      setEmail('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-obsidian text-white mt-auto">
      {/* Service Promises Bar */}
      <div className="border-b border-white/10">
        <div className="container-editorial py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex items-start gap-4">
            <Truck className="w-5 h-5 text-beige-300 shrink-0 mt-0.5" strokeWidth={1.4} />
            <div>
              <h4 className="text-xs uppercase tracking-[0.2em] font-semibold mb-1">
                Express Delivery
              </h4>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Complimentary shipping on orders above ₹1,499 across India.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <RotateCcw className="w-5 h-5 text-beige-300 shrink-0 mt-0.5" strokeWidth={1.4} />
            <div>
              <h4 className="text-xs uppercase tracking-[0.2em] font-semibold mb-1">
                Effortless Returns
              </h4>
              <p className="text-xs text-neutral-400 leading-relaxed">
                15-day hassle-free returns and exchanges on unworn garments.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <ShieldCheck className="w-5 h-5 text-beige-300 shrink-0 mt-0.5" strokeWidth={1.4} />
            <div>
              <h4 className="text-xs uppercase tracking-[0.2em] font-semibold mb-1">
                Secure Checkout
              </h4>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Protected payments via Razorpay, UPI, Cards &amp; Cash on Delivery.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="container-editorial py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-4 space-y-5">
          <Link to="/" className="font-serif text-3xl tracking-[0.22em] font-medium block">
            STYLEHUB
          </Link>
          <p className="text-sm text-neutral-400 leading-relaxed max-w-sm">
            Modern silhouettes, tactile natural fabrics, and timeless neutrals crafted for men,
            women, and kids. Redefine your wardrobe every season.
          </p>
          <form onSubmit={handleSubscribe} className="pt-2">
            <label htmlFor="footer-newsletter" className="text-[11px] uppercase tracking-[0.2em] text-beige-300 block mb-2.5">
              Join the Editorial List
            </label>
            <div className="flex border-b border-white/30 focus-within:border-white transition-colors">
              <input
                id="footer-newsletter"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                className="flex-1 bg-transparent py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-2 text-beige-200 hover:text-white transition-colors"
                aria-label="Subscribe"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <h4 className="text-[11px] uppercase tracking-[0.22em] text-beige-300 font-semibold">
            Shop
          </h4>
          <ul className="space-y-2.5 text-sm text-neutral-400">
            <li><Link to="/products?gender=men" className="hover:text-white transition-colors">Men</Link></li>
            <li><Link to="/products?gender=women" className="hover:text-white transition-colors">Women</Link></li>
            <li><Link to="/products?gender=kids" className="hover:text-white transition-colors">Kids</Link></li>
            <li><Link to="/products?newArrival=true" className="hover:text-white transition-colors">New Arrivals</Link></li>
            <li><Link to="/products?sale=true" className="hover:text-white transition-colors">Sale &amp; Offers</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-3 space-y-4">
          <h4 className="text-[11px] uppercase tracking-[0.22em] text-beige-300 font-semibold">
            Client Care
          </h4>
          <ul className="space-y-2.5 text-sm text-neutral-400">
            <li><Link to="/orders" className="hover:text-white transition-colors">Track Your Order</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
            <li><Link to="/faq" className="hover:text-white transition-colors">FAQs</Link></li>
            <li><Link to="/return-policy" className="hover:text-white transition-colors">Return &amp; Refund Policy</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-3 space-y-4">
          <h4 className="text-[11px] uppercase tracking-[0.22em] text-beige-300 font-semibold">
            Company
          </h4>
          <ul className="space-y-2.5 text-sm text-neutral-400">
            <li><Link to="/hub" className="hover:text-white transition-colors">Website Hub</Link></li>
            <li><Link to="/about" className="hover:text-white transition-colors">About STYLEHUB</Link></li>
            <li><Link to="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-white transition-colors">Terms &amp; Conditions</Link></li>
            <li><Link to="/profile" className="hover:text-white transition-colors">My Account</Link></li>
          </ul>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-white/10">
        <div className="container-editorial py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>&copy; {new Date().getFullYear()} STYLEHUB Fashion &amp; Clothing Store. All rights reserved.</p>
          <p className="tracking-widest uppercase text-[10px] text-neutral-400">
            Crafted with minimalist luxury &bull; Secure Razorpay Test Integration
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
