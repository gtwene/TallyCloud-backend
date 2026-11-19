const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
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
  registerBusinessValidator,
  validate,
  authController.registerBusiness
);

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post(
  '/register',
  registerValidator,
  validate,
  authController.register
);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post(
  '/login',
  loginValidator,
  validate,
  authController.login
);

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
router.post('/verify-pin', authenticate, authController.verifyPin);

module.exports = router;
