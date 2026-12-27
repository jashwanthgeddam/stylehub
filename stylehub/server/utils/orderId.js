import crypto from 'crypto';

export const generateOrderId = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SH-${y}${m}${d}-${rand}`;
};

export const DELIVERY_FREE_THRESHOLD = 1499;
export const STANDARD_DELIVERY_CHARGE = 99;

export const calculateDeliveryCharge = (subtotalAfterDiscount) => {
  if (subtotalAfterDiscount <= 0) return 0;
  return subtotalAfterDiscount >= DELIVERY_FREE_THRESHOLD ? 0 : STANDARD_DELIVERY_CHARGE;
};
