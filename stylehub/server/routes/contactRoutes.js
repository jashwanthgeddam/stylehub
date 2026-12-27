import express from 'express';
import { body } from 'express-validator';
import { handleValidation } from '../middleware/validate.js';
import {
  submitContactMessage,
  subscribeToNewsletter,
} from '../controllers/contactController.js';

const router = express.Router();

router.post(
  '/newsletter',
  [body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email address.')],
  handleValidation,
  subscribeToNewsletter
);

router.post(
  '/contact',
  [
    body('name')
      .trim()
      .isLength({ min: 1, max: 80 })
      .withMessage('Name must be between 1 and 80 characters.'),
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Please enter a valid email address.'),
    body('subject')
      .optional()
      .trim()
      .isLength({ max: 120 })
      .withMessage('Subject cannot exceed 120 characters.'),
    body('message')
      .trim()
      .isLength({ min: 10, max: 5000 })
      .withMessage('Message must be between 10 and 5000 characters.'),
  ],
  handleValidation,
  submitContactMessage
);

export default router;
