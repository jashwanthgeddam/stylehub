import ContactMessage from '../models/ContactMessage.js';
import NewsletterSubscription from '../models/NewsletterSubscription.js';

export const submitContactMessage = async (req, res, next) => {
  try {
    const { name, email, subject = '', message } = req.body;
    await ContactMessage.create({ name, email, subject, message });

    res.status(201).json({
      message: 'Thank you for reaching out. Our concierge team will respond within 24 hours.',
    });
  } catch (err) {
    next(err);
  }
};

export const subscribeToNewsletter = async (req, res, next) => {
  try {
    const email = req.body.email.toLowerCase();
    const existing = await NewsletterSubscription.findOne({ email });
    if (existing) {
      return res.json({ message: 'This email is already subscribed to the newsletter.' });
    }

    await NewsletterSubscription.create({ email });
    res.status(201).json({
      message: 'Welcome to STYLEHUB! You are subscribed for exclusive drops and 10% off.',
    });
  } catch (err) {
    next(err);
  }
};

export const getContactMessages = async (_req, res, next) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 });
    res.json({ messages });
  } catch (err) {
    next(err);
  }
};

export const updateContactMessageStatus = async (req, res, next) => {
  try {
    const allowedStatuses = ['New', 'In Progress', 'Resolved'];
    if (!allowedStatuses.includes(req.body.status)) {
      return res.status(400).json({ message: 'Invalid message status.' });
    }

    const message = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );
    if (!message) return res.status(404).json({ message: 'Contact message not found.' });

    res.json({ message: 'Contact message status updated.', contactMessage: message });
  } catch (err) {
    next(err);
  }
};

export const getNewsletterSubscribers = async (_req, res, next) => {
  try {
    const subscribers = await NewsletterSubscription.find()
      .select('email createdAt')
      .sort({ createdAt: -1 });
    res.json({ subscribers });
  } catch (err) {
    next(err);
  }
};
