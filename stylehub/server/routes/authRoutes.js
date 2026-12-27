import express from 'express';
import { body } from 'express-validator';
import {
  register,
  login,
  loginWithPhone,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';

const router = express.Router();

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Please enter your full name.'),
    body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email address.'),
    body('phone')
      .trim()
      .matches(/^\+?[0-9\s()-]{7,20}$/)
      .withMessage('Please enter a valid mobile number.'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long.'),
  ],
  handleValidation,
  register
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email address.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  handleValidation,
  login
);

router.post(
  '/login/phone',
  [
    body('phone')
      .trim()
      .matches(/^\+?[0-9\s()-]{7,20}$/)
      .withMessage('Please enter a valid mobile number.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  handleValidation,
  loginWithPhone
);

router.get('/me', protect, getMe);
router.put(
  '/profile',
  protect,
  [
    body('phone')
      .optional()
      .trim()
      .custom((value) => value === '' || /^\+?[0-9\s()-]{7,20}$/.test(value))
      .withMessage('Please enter a valid mobile number.'),
  ],
  handleValidation,
  updateProfile
);

router.put(
  '/change-password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters.'),
  ],
  handleValidation,
  changePassword
);

router.post(
  '/forgot-password',
  [body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email.')],
  handleValidation,
  forgotPassword
);

router.post(
  '/reset-password/:token',
  [
    body('password')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters.'),
  ],
  handleValidation,
  resetPassword
);

export default router;
