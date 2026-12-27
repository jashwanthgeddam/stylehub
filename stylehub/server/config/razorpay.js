import Razorpay from 'razorpay';

export const isRazorpayConfigured = () => {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  return (
    keyId.startsWith('rzp_') &&
    !keyId.includes('placeholder') &&
    keySecret.length > 0 &&
    !keySecret.includes('your_razorpay')
  );
};

let instance = null;

export const getRazorpayInstance = () => {
  if (!isRazorpayConfigured()) return null;
  if (!instance) {
    instance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return instance;
};
