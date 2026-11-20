const express = require('express');
const router = express.Router();
const businessController = require('../controllers/business.controller');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { updateBusinessConfigValidator } = require('../validators/business.validator');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/v1/business/subscription
 * @desc    Get active company subscription usage, limits, and available plans
 * @access  Private (All authenticated users)
 */
router.get('/subscription', businessController.getSubscriptionUsage);

/**
 * @route   GET /api/v1/business/notifications/status
 * @desc    Check configured SMS & Email provider status
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.get('/notifications/status', authorize('SUPER_ADMIN', 'ADMIN'), businessController.getNotificationStatus);

/**
 * @route   POST /api/v1/business/notifications/test
 * @desc    Send a test SMS or Email alert
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.post('/notifications/test', authorize('SUPER_ADMIN', 'ADMIN'), businessController.sendTestNotification);

/**
 * @route   GET /api/v1/business/all
 * @desc    Platform Owner: Get all registered companies
 * @access  Private (SUPER_ADMIN only)
 */
router.get('/all', authorize('SUPER_ADMIN'), businessController.getAllBusinesses);

/**
 * @route   PATCH /api/v1/business/:id/plan
 * @desc    Platform Owner: Update a company's plan tier, limits, or status
 * @access  Private (SUPER_ADMIN only)
 */
router.patch('/:id/plan', authorize('SUPER_ADMIN'), businessController.updateBusinessPlan);

/**
 * @route   GET /api/v1/business/types
 * @desc    Get available business types
 * @access  Private (All authenticated users)
 */
router.get('/types', businessController.getBusinessTypes);

/**
 * @route   GET /api/v1/business/currencies
 * @desc    Get supported currencies
 * @access  Private (All authenticated users)
 */
router.get('/currencies', businessController.getSupportedCurrencies);

/**
 * @route   GET /api/v1/business/timezones
 * @desc    Get supported timezones
 * @access  Private (All authenticated users)
 */
router.get('/timezones', businessController.getSupportedTimezones);

/**
 * @route   GET /api/v1/business/date-formats
 * @desc    Get available date formats
 * @access  Private (All authenticated users)
 */
router.get('/date-formats', businessController.getDateFormats);

/**
 * @route   GET /api/v1/business/time-formats
 * @desc    Get available time formats
 * @access  Private (All authenticated users)
 */
router.get('/time-formats', businessController.getTimeFormats);

/**
 * @route   GET /api/v1/business
 * @desc    Get business configuration
 * @access  Private (All authenticated users)
 */
router.get('/', businessController.getBusinessConfig);

/**
 * @route   PUT /api/v1/business
 * @desc    Update business configuration
 * @access  Private (SUPER_ADMIN and ADMIN)
 */
router.put(
  '/',
  authorize('SUPER_ADMIN', 'ADMIN'),
  updateBusinessConfigValidator,
  validate,
  businessController.updateBusinessConfig
);

/**
 * @route   POST /api/v1/business/reset
 * @desc    Reset business configuration to defaults
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.post(
  '/reset',
  authorize('SUPER_ADMIN', 'ADMIN'),
  businessController.resetBusinessConfig
);

module.exports = router;
