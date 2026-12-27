import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import Breadcrumb from '../../components/common/Breadcrumb.jsx';

const FAQS = [
  {
    q: 'How long does shipping take across India?',
    a: 'Orders are dispatched within 24–48 business hours. Metro deliveries typically arrive in 3–4 business days, and other PIN codes in 4–6 business days. Delivery is complimentary on orders above ₹1,499.',
  },
  {
    q: 'What is your return and exchange policy?',
    a: 'Unworn garments with original tags intact can be returned within 15 days of delivery directly from your Order History page. Once approved and picked up, refunds are issued within 5–7 business days.',
  },
  {
    q: 'Are card details safe when paying online?',
    a: 'Absolutely. STYLEHUB integrates with Razorpay in test mode and never collects or stores your card numbers, CVVs, or banking passwords on our servers.',
  },
  {
    q: 'How do I choose the right size?',
    a: 'Every product page includes a detailed Size & Fit Guide with both inch and centimeter measurements for Men, Women, and Kids.',
  },
  {
    q: 'Can I apply a promo code at checkout?',
    a: 'Yes! You can apply codes like STYLE10, FIRST20, or ATELIER500 right inside your Shopping Bag before proceeding to checkout.',
  },
  {
    q: 'Can I cancel my order after placing it?',
    a: 'Orders in Order Placed, Confirmed, or Packed status can be cancelled instantly from your Order Details page.',
  },
];

const FaqPage = () => {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <div className="page-transition container-editorial py-10 sm:py-14 max-w-4xl">
      <Breadcrumb items={[{ label: 'FAQs' }]} />

      <div className="py-6 mb-10 border-b border-beige-200">
        <p className="section-eyebrow">Help Center</p>
        <h1 className="font-serif text-3xl sm:text-5xl text-obsidian">
          Frequently Asked Questions
        </h1>
      </div>

      <div className="divide-y divide-beige-200 border-y border-beige-200">
        {FAQS.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div key={item.q}>
              <button
                type="button"
                onClick={() => setOpenIdx(open ? -1 : idx)}
                className="w-full py-6 flex items-center justify-between gap-4 text-left"
              >
                <span className="font-serif text-xl text-obsidian">{item.q}</span>
                <ChevronDown
                  className={`w-5 h-5 text-obsidian shrink-0 transition-transform duration-300 ${
                    open ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {open && (
                <p className="pb-6 text-sm text-neutral-600 leading-relaxed max-w-2xl">
                  {item.a}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FaqPage;
