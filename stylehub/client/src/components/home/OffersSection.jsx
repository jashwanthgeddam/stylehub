import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check, ArrowRight, Tag } from 'lucide-react';
import { useToast } from '../../context/ToastContext.jsx';

const OffersSection = ({ coupons = [] }) => {
  const [copied, setCopied] = useState(null);
  const { toast } = useToast();

  const handleCopy = (code) => {
    navigator.clipboard?.writeText(code);
    setCopied(code);
    toast.success(`Coupon ${code} copied to clipboard!`);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <section className="bg-beige-100 border-y border-beige-200 py-16 sm:py-24">
      <div className="container-editorial">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <p className="section-eyebrow">Special Offers</p>
            <h2 className="font-serif text-4xl sm:text-5xl text-obsidian leading-tight">
              The Seasonal Atelier Edit
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed max-w-md">
              Enjoy up to 35% off curated essentials plus extra savings at checkout with our
              exclusive privilege codes.
            </p>
            <Link to="/products?sale=true" className="btn-primary">
              Shop Sale Collection <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(coupons.length > 0
              ? coupons.slice(0, 4)
              : [
                  { code: 'FIRST20', description: '20% off welcome offer on orders above ₹1,999' },
                  { code: 'STYLE10', description: '10% off on orders above ₹1,499' },
                  { code: 'ATELIER500', description: 'Flat ₹500 off above ₹3,999' },
                  { code: 'SEASON15', description: '15% off seasonal curation' },
                ]
            ).map((c) => (
              <div
                key={c.code}
                className="bg-white border border-beige-200 p-5 flex flex-col justify-between gap-4 hover:border-obsidian transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-beige-600 font-semibold">
                    <Tag className="w-3.5 h-3.5" /> Exclusive Code
                  </div>
                </div>
                <div>
                  <p className="font-serif text-2xl text-obsidian tracking-wider mb-1">{c.code}</p>
                  <p className="text-xs text-neutral-600 leading-relaxed">{c.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(c.code)}
                  className="inline-flex items-center justify-between px-3.5 py-2 border border-dashed border-obsidian/40 bg-ivory text-[11px] uppercase tracking-[0.18em] font-medium text-obsidian hover:border-obsidian transition-colors"
                >
                  <span>{copied === c.code ? 'Copied' : 'Copy Code'}</span>
                  {copied === c.code ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default OffersSection;
