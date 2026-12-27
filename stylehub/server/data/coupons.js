const inDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};

const coupons = [
  {
    code: 'STYLE10',
    description: '10% off on orders above ₹1,499',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 1499,
    maxDiscountAmount: 1000,
    usageLimit: 500,
    expiresAt: inDays(180),
    isActive: true,
  },
  {
    code: 'FIRST20',
    description: '20% off welcome offer for new shoppers',
    discountType: 'percentage',
    discountValue: 20,
    minOrderAmount: 1999,
    maxDiscountAmount: 1500,
    usageLimit: 300,
    expiresAt: inDays(120),
    isActive: true,
  },
  {
    code: 'ATELIER500',
    description: 'Flat ₹500 off on orders above ₹3,999',
    discountType: 'fixed',
    discountValue: 500,
    minOrderAmount: 3999,
    maxDiscountAmount: 500,
    usageLimit: 250,
    expiresAt: inDays(90),
    isActive: true,
  },
  {
    code: 'SEASON15',
    description: '15% off seasonal curation',
    discountType: 'percentage',
    discountValue: 15,
    minOrderAmount: 2499,
    maxDiscountAmount: 1200,
    usageLimit: 400,
    expiresAt: inDays(60),
    isActive: true,
  },
];

export default coupons;
