const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscription.controller');
const { authenticate, authorize } = require('../middlewares/auth');

/**
 * @route   GET /api/v1/subscription/tiers
 * @desc    Get all available subscription plan tiers with real-time pricing and active discounts
 * @access  Public / All authenticated users
 */
router.get('/tiers', (req, res) => subscriptionController.getPlanTiers(req, res));

/**
 * @route   POST /api/v1/subscription/tiers/seed
 * @desc    Super Admin: Seed or restore default subscription plan tiers
 * @access  Private (SUPER_ADMIN only)
 */
router.post('/tiers/seed', authenticate, authorize('SUPER_ADMIN'), (req, res) =>
  subscriptionController.seedPlanTiers(req, res)
);

/**
 * @route   PATCH /api/v1/subscription/tiers/:code
 * @desc    Super Admin: Update subscription tier price, discount, or limits
 * @access  Private (SUPER_ADMIN only)
 */
router.patch('/tiers/:code', authenticate, authorize('SUPER_ADMIN'), (req, res) =>
  subscriptionController.updatePlanTier(req, res)
);

/**
 * @route   POST /api/v1/subscription/paystack/webhook
 * @desc    Public webhook receiver for Paystack events (automatic upgrade upon charge.success)
 * @access  Public (Protected by Paystack HMAC SHA-512 signature)
 */
router.post('/paystack/webhook', (req, res) => subscriptionController.handleWebhook(req, res));

/**
 * @route   POST /api/v1/subscription/paystack/initialize
 * @desc    Initialize a Paystack checkout transaction for the logged in business
 * @access  Private (Authenticated company users)
 */
router.post('/paystack/initialize', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), (req, res) =>
  subscriptionController.initializePayment(req, res)
);

/**
 * @route   POST /api/v1/subscription/paystack/verify
 * @desc    Verify Paystack payment by reference and upgrade company immediately
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.post('/paystack/verify', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), (req, res) =>
  subscriptionController.verifyPayment(req, res)
);

module.exports = router;
