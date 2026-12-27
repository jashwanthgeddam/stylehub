import crypto from 'crypto';
import User from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';
import normalizePhone from '../utils/normalizePhone.js';

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  avatar: user.avatar,
  addresses: user.addresses || [],
  createdAt: user.createdAt,
});

// @desc    Register new customer
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    const normalizedPhone = normalizePhone(phone);

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    if (normalizedPhone && (await User.exists({ phone: normalizedPhone }))) {
      return res.status(409).json({ message: 'An account with this phone number already exists.' });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      phone: normalizedPhone,
      role: 'customer',
    });

    const token = generateToken(user._id, user.role);
    res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = generateToken(user._id, user.role);
    res.json({
      message: `Welcome back, ${user.name.split(' ')[0]}!`,
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Login user with a mobile number
// @route   POST /api/auth/login/phone
// @access  Public
export const loginWithPhone = async (req, res, next) => {
  try {
    const phone = normalizePhone(req.body.phone);
    const rawPhone = req.body.phone.trim();
    const users = await User.find({
      $or: [{ phone }, { phone: rawPhone }],
    }).select('+password');

    if (users.length !== 1 || !(await users[0].matchPassword(req.body.password))) {
      return res.status(401).json({ message: 'Invalid mobile number or password.' });
    }

    const user = users[0];
    const token = generateToken(user._id, user.role);
    res.json({
      message: `Welcome back, ${user.name.split(' ')[0]}!`,
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res) => {
  res.json({ user: formatUser(req.user) });
};

// @desc    Update profile (name, phone, addresses)
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const { name, phone, addresses } = req.body;
    if (name !== undefined) user.name = name.trim();
    if (phone !== undefined) {
      const normalizedPhone = normalizePhone(phone);
      if (
        normalizedPhone &&
        (await User.exists({ phone: normalizedPhone, _id: { $ne: user._id } }))
      ) {
        return res.status(409).json({ message: 'An account with this phone number already exists.' });
      }
      user.phone = normalizedPhone;
    }
    if (Array.isArray(addresses)) {
      user.addresses = addresses;
    }

    await user.save();
    res.json({
      message: 'Profile updated successfully.',
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    if (!user || !(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};

// @desc    Forgot password (generates reset token)
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });

    // Always return generic message in production to avoid account enumeration
    if (!user) {
      return res.json({
        message: 'If an account matches that email, a password reset link has been generated.',
      });
    }

    const resetToken = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[STYLEHUB] Password reset URL for ${user.email}: ${resetUrl}`);
    }

    res.json({
      message: 'Password reset instructions have been sent to your email.',
      ...(process.env.NODE_ENV !== 'production' ? { resetToken, resetUrl } : {}),
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Reset password with token
// @route   POST /api/auth/reset-password/:token
// @access  Public
export const resetPassword = async (req, res, next) => {
  try {
    const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Reset token is invalid or has expired.' });
    }

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    const token = generateToken(user._id, user.role);
    res.json({
      message: 'Password reset successful. You are now logged in.',
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};
