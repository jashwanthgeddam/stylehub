import Breadcrumb from '../../components/common/Breadcrumb.jsx';

const CONTENT = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: 'Information We Collect',
        body: 'We collect only the information needed to fulfill your orders and improve your shopping experience, including your name, email address, phone number, shipping addresses, and order history.',
      },
      {
        heading: 'Payment Security',
        body: 'STYLEHUB never stores debit/credit card numbers, CVVs, or UPI PINs. Online transactions are processed securely through Razorpay in test/encrypted mode using verified tokens.',
      },
      {
        heading: 'Data Protection & Cookies',
        body: 'Your account password is protected using strong bcrypt hashing. Local storage is used strictly to preserve your shopping bag, wishlist, and session across browser refreshes.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    updated: 'December 2026',
    sections: [
      {
        heading: 'Use of Platform',
        body: 'By browsing and placing orders on STYLEHUB, you agree to provide accurate delivery and contact details and use the platform solely for lawful personal purchases.',
      },
      {
        heading: 'Pricing & Availability',
        body: 'All prices are displayed in Indian Rupees (INR) inclusive of applicable taxes. Inventory and promotional coupon availability are validated in real time during checkout.',
      },
      {
        heading: 'Intellectual Property',
        body: 'All brand assets, typography, product descriptions, and editorial imagery remain the property of STYLEHUB and their respective rights holders.',
      },
    ],
  },
  returns: {
    title: 'Return & Refund Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: '15-Day Return Window',
        body: 'Eligible unworn, unwashed items with original tags intact may be returned within 15 days of delivery directly from your Order History page.',
      },
      {
        heading: 'Refund Processing',
        body: 'Once your returned garment clears quality inspection, refunds are initiated to your original payment method within 5–7 business days. COD refunds are issued via bank transfer or store credit.',
      },
      {
        heading: 'Order Cancellations',
        body: 'Orders may be cancelled prior to shipment (while in Order Placed, Confirmed, or Packed status). Cancelled prepaid orders receive automatic refund initiation.',
      },
    ],
  },
};

const PolicyPage = ({ type = 'privacy' }) => {
  const doc = CONTENT[type] || CONTENT.privacy;

  return (
    <div className="page-transition container-editorial py-10 sm:py-14 max-w-4xl">
      <Breadcrumb items={[{ label: doc.title }]} />
      <div className="py-6 mb-10 border-b border-beige-200">
        <p className="section-eyebrow">Legal &amp; Policies</p>
        <h1 className="font-serif text-3xl sm:text-5xl text-obsidian mb-2">{doc.title}</h1>
        <p className="text-xs text-neutral-500">Last updated: {doc.updated}</p>
      </div>
      <div className="space-y-8">
        {doc.sections.map((s) => (
          <section key={s.heading} className="space-y-2.5">
            <h2 className="font-serif text-2xl text-obsidian">{s.heading}</h2>
            <p className="text-sm text-neutral-600 leading-relaxed">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
};

export default PolicyPage;
