export const formatCurrency = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const ORDER_STATUS_STEPS = [
  'Order Placed',
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export const ORDER_STATUS_STYLES = {
  'Order Placed': 'bg-beige-100 text-beige-700 border-beige-200',
  Confirmed: 'bg-neutral-100 text-neutral-800 border-neutral-300',
  Packed: 'bg-amber-50 text-amber-800 border-amber-200',
  Shipped: 'bg-sky-50 text-sky-800 border-sky-200',
  'Out for Delivery': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const DELIVERY_FREE_THRESHOLD = 1499;
export const STANDARD_DELIVERY_CHARGE = 99;

export const getDeliveryCharge = (amount) => {
  if (!amount || amount <= 0) return 0;
  return amount >= DELIVERY_FREE_THRESHOLD ? 0 : STANDARD_DELIVERY_CHARGE;
};

export const NAV_CATEGORIES = {
  men: [
    { name: 'T-shirts', slug: 'men-t-shirts' },
    { name: 'Shirts', slug: 'men-shirts' },
    { name: 'Jeans', slug: 'men-jeans' },
    { name: 'Trousers', slug: 'men-trousers' },
    { name: 'Hoodies', slug: 'men-hoodies' },
    { name: 'Jackets', slug: 'men-jackets' },
    { name: 'Traditional Wear', slug: 'men-traditional-wear' },
  ],
  women: [
    { name: 'Tops', slug: 'women-tops' },
    { name: 'Dresses', slug: 'women-dresses' },
    { name: 'Kurtis', slug: 'women-kurtis' },
    { name: 'Sarees', slug: 'women-sarees' },
    { name: 'Jeans', slug: 'women-jeans' },
    { name: 'Skirts', slug: 'women-skirts' },
    { name: 'Western Wear', slug: 'women-western-wear' },
  ],
  kids: [
    { name: 'Boys Clothing', slug: 'kids-boys-clothing' },
    { name: 'Girls Clothing', slug: 'kids-girls-clothing' },
    { name: 'Kids T-shirts', slug: 'kids-t-shirts' },
    { name: 'Kids Dresses', slug: 'kids-dresses' },
    { name: 'Kids Sets', slug: 'kids-sets' },
  ],
};

export const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
