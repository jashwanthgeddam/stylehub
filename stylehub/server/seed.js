import dotenv from 'dotenv';
import connectDB from './config/db.js';
import User from './models/User.js';
import Category from './models/Category.js';
import Product from './models/Product.js';
import Coupon from './models/Coupon.js';
import Review from './models/Review.js';
import Order from './models/Order.js';
import Payment from './models/Payment.js';
import categoriesData from './data/categories.js';
import productsData from './data/products.js';
import couponsData from './data/coupons.js';
import { generateOrderId } from './utils/orderId.js';

dotenv.config();

const seed = async () => {
  try {
    await connectDB();
    console.log('Seeding STYLEHUB database...');

    // 1. Seed Users (Admin + Demo Customer)
    let admin = await User.findOne({ email: 'admin@stylehub.com' });
    if (!admin) {
      admin = await User.create({
        name: 'STYLEHUB Administrator',
        email: 'admin@stylehub.com',
        password: process.env.SEED_ADMIN_PASSWORD || 'Admin@12345',
        phone: '9876543210',
        role: 'admin',
      });
      console.log('Created admin user: admin@stylehub.com');
    }

    let customer = await User.findOne({ email: 'customer@stylehub.com' });
    if (!customer) {
      customer = await User.create({
        name: 'Ananya Sharma',
        email: 'customer@stylehub.com',
        password: process.env.SEED_CUSTOMER_PASSWORD || 'Customer@123',
        phone: '9820123456',
        role: 'customer',
        addresses: [
          {
            fullName: 'Ananya Sharma',
            phone: '9820123456',
            addressLine: '42 Linking Road, Bandra West',
            city: 'Mumbai',
            state: 'Maharashtra',
            pinCode: '400050',
            isDefault: true,
          },
        ],
      });
      console.log('Created demo customer: customer@stylehub.com');
    }

    // 2. Seed Categories
    const categoryMap = new Map();
    for (const cat of categoriesData) {
      const saved = await Category.findOneAndUpdate(
        { slug: cat.slug },
        { $set: cat },
        { upsert: true, new: true }
      );
      categoryMap.set(cat.slug, saved);
    }
    console.log(`Synced ${categoriesData.length} categories.`);

    // 3. Seed Products
    const savedProducts = [];
    for (const item of productsData) {
      const cat = categoryMap.get(item.categorySlug);
      let existing = await Product.findOne({ slug: item.slug });
      if (!existing) {
        existing = await Product.create({
          ...item,
          category: cat?._id,
          sku: `SH-${item.gender[0].toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`,
        });
      }
      savedProducts.push(existing);
    }
    console.log(`Synced ${savedProducts.length} products.`);

    // 4. Seed Coupons
    for (const c of couponsData) {
      await Coupon.findOneAndUpdate(
        { code: c.code },
        { $set: c },
        { upsert: true, new: true }
      );
    }
    console.log(`Synced ${couponsData.length} coupons.`);

    // 5. Seed Sample Reviews (idempotent per product/user)
    const sampleReviews = [
      {
        rating: 5,
        title: 'Exceptional fabric quality',
        comment: 'The drape and stitching genuinely feel like a luxury boutique piece. Fits true to size.',
      },
      {
        rating: 4,
        title: 'Refined everyday essential',
        comment: 'Love the neutral beige tone—pairs effortlessly with my wardrobe. Fast delivery too.',
      },
      {
        rating: 5,
        title: 'Worth every rupee',
        comment: 'Arrived neatly packed in minimalist tissue. Already ordered a second colourway.',
      },
    ];

    for (let i = 0; i < savedProducts.length; i++) {
      const prod = savedProducts[i];
      const existingReview = await Review.findOne({ product: prod._id, user: customer._id });
      if (!existingReview) {
        const template = sampleReviews[i % sampleReviews.length];
        await Review.create({
          product: prod._id,
          user: customer._id,
          userName: customer.name,
          rating: template.rating,
          title: template.title,
          comment: template.comment,
          isVerifiedPurchase: true,
        });
      }
    }
    console.log('Seeded customer reviews and updated product ratings.');

    // 6. Seed 2 Sample Orders if none exist
    const orderCount = await Order.countDocuments();
    if (orderCount === 0 && savedProducts.length >= 4) {
      const p1 = savedProducts[0];
      const p2 = savedProducts[11];
      const total1 = p1.discountedPrice + p2.discountedPrice;

      const order1 = await Order.create({
        orderId: generateOrderId(),
        user: customer._id,
        items: [
          {
            product: p1._id,
            name: p1.name,
            slug: p1.slug,
            image: p1.images[0],
            size: 'M',
            color: p1.colors[0].name,
            quantity: 1,
            originalPrice: p1.originalPrice,
            price: p1.discountedPrice,
          },
          {
            product: p2._id,
            name: p2.name,
            slug: p2.slug,
            image: p2.images[0],
            size: 'S',
            color: p2.colors[0].name,
            quantity: 1,
            originalPrice: p2.originalPrice,
            price: p2.discountedPrice,
          },
        ],
        shippingAddress: {
          fullName: customer.name,
          email: customer.email,
          phone: '9820123456',
          addressLine: '42 Linking Road, Bandra West',
          city: 'Mumbai',
          state: 'Maharashtra',
          pinCode: '400050',
        },
        paymentMethod: 'RAZORPAY',
        paymentStatus: 'Paid',
        subtotal: p1.originalPrice + p2.originalPrice,
        productDiscount: p1.originalPrice + p2.originalPrice - total1,
        deliveryCharge: 0,
        totalAmount: total1,
        orderStatus: 'Delivered',
        statusHistory: [
          { status: 'Order Placed', note: 'Order received by STYLEHUB.' },
          { status: 'Confirmed', note: 'Payment verified in test mode.' },
          { status: 'Packed', note: 'Carefully packed at Mumbai studio.' },
          { status: 'Shipped', note: 'Handed to express courier.' },
          { status: 'Out for Delivery', note: 'Out for delivery in Bandra West.' },
          { status: 'Delivered', note: 'Delivered successfully.' },
        ],
        estimatedDelivery: new Date(),
      });

      const pay1 = await Payment.create({
        order: order1._id,
        user: customer._id,
        amount: total1,
        currency: 'INR',
        method: 'RAZORPAY',
        status: 'Captured',
        mode: 'test',
        transactionReference: 'pay_sim_demo001',
        paidAt: new Date(),
      });
      order1.paymentRef = pay1._id;
      await order1.save();

      const p3 = savedProducts[5];
      const order2 = await Order.create({
        orderId: generateOrderId(),
        user: customer._id,
        items: [
          {
            product: p3._id,
            name: p3.name,
            slug: p3.slug,
            image: p3.images[0],
            size: 'L',
            color: p3.colors[0].name,
            quantity: 1,
            originalPrice: p3.originalPrice,
            price: p3.discountedPrice,
          },
        ],
        shippingAddress: {
          fullName: customer.name,
          email: customer.email,
          phone: '9820123456',
          addressLine: '42 Linking Road, Bandra West',
          city: 'Mumbai',
          state: 'Maharashtra',
          pinCode: '400050',
        },
        paymentMethod: 'COD',
        paymentStatus: 'Pending',
        subtotal: p3.originalPrice,
        productDiscount: p3.originalPrice - p3.discountedPrice,
        deliveryCharge: 0,
        totalAmount: p3.discountedPrice,
        orderStatus: 'Shipped',
        statusHistory: [
          { status: 'Order Placed', note: 'Order received by STYLEHUB.' },
          { status: 'Confirmed', note: 'Confirmed for Cash on Delivery.' },
          { status: 'Packed', note: 'Packed at studio.' },
          { status: 'Shipped', note: 'In transit to Mumbai hub.' },
        ],
        estimatedDelivery: new Date(Date.now() + 2 * 86400000),
      });

      const pay2 = await Payment.create({
        order: order2._id,
        user: customer._id,
        amount: p3.discountedPrice,
        currency: 'INR',
        method: 'COD',
        status: 'Pending',
        mode: 'test',
        transactionReference: 'COD-DEMO-002',
      });
      order2.paymentRef = pay2._id;
      await order2.save();

      console.log('Seeded 2 sample orders for dashboard & history.');
    }

    console.log('\n✅ STYLEHUB database seed complete!');
    console.log('-------------------------------------------');
    console.log('Admin Login    : admin@stylehub.com / Admin@12345');
    console.log('Customer Login : customer@stylehub.com / Customer@123');
    console.log('Active Coupons : STYLE10, FIRST20, ATELIER500, SEASON15');
    console.log('-------------------------------------------');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
};

seed();
