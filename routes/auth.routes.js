const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const {
  loginLimiter,
  pinVerifyLimiter,
  signupLimiter,
  otpRequestLimiter,
  otpVerifyLimiter,
} = require('../middlewares/rateLimiter');
const {
  registerBusinessValidator,
  registerValidator,
  loginValidator,
  changePasswordValidator
} = require('../validators/auth.validator');

/**
 * @route   GET /api/v1/auth/setup-options
 * @desc    Get public setup options (business types, currencies, timezones)
 * @access  Public
 */
router.get('/setup-options', authController.getSetupOptions);

/**
 * @route   GET /api/v1/auth/workspace/:slug
 * @desc    Get public company workspace profile by URL slug
 * @access  Public
 */
router.get('/workspace/:slug', authController.getWorkspaceBySlug);

/**
 * @route   POST /api/v1/auth/register-business
 * @desc    Self-service company and owner account registration
 * @access  Public
 */
router.post(
  '/register-business',
  signupLimiter,
  registerBusinessValidator,
  validate,
  authController.registerBusiness
);

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new user (Admin/Super Admin only)
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.post(
  '/register',
  authenticate,
  authorize('SUPER_ADMIN', 'ADMIN'),
  registerValidator,
  validate,
  (req, res, next) => {
    if (req.user.role?.name !== 'SUPER_ADMIN') {
      req.body.businessId = req.user.businessId;
    }
    return authController.register(req, res, next);
  }
);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post(
  '/login',
  loginLimiter,
  loginValidator,
  validate,
  authController.login
);

/**
 * @route   POST /api/v1/auth/forgot-password
 * @desc    Request 6-digit SMS/Email OTP for password reset
 * @access  Public
 */
router.post('/forgot-password', otpRequestLimiter, authController.forgotPassword);

/**
 * @route   POST /api/v1/auth/reset-password
 * @desc    Verify OTP and reset user password
 * @access  Public
 */
router.post('/reset-password', otpVerifyLimiter, authController.resetPassword);

/**
 * @route   GET /api/v1/auth/profile
 * @desc    Get current user profile
 * @access  Private
 */
router.get(
  '/profile',
  authenticate,
  authController.getProfile
);

/**
 * @route   POST /api/v1/auth/change-password
 * @desc    Change user password
 * @access  Private
 */
router.post(
  '/change-password',
  authenticate,
  changePasswordValidator,
  validate,
  authController.changePassword
);

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Logout user (client-side token removal)
 * @access  Private
 */
router.post(
  '/logout',
  authenticate,
  authController.logout
);

/**
 * @route   POST /api/v1/auth/pin
 * @desc    Set or update Manager/Admin Override PIN
 * @access  Private (ADMIN, MANAGER, SUPER_ADMIN)
 */
router.post('/pin', authenticate, authController.setPin);

/**
 * @route   GET /api/v1/auth/pin-status
 * @desc    Check if business has Manager PINs configured
 * @access  Private
 */
router.get('/pin-status', authenticate, authController.getPinStatus);

/**
 * @route   POST /api/v1/auth/verify-pin
 * @desc    Verify Manager Override PIN for restricted cashier actions
 * @access  Private
 */
router.post('/verify-pin', authenticate, pinVerifyLimiter, authController.verifyPin);

module.exports = router;
