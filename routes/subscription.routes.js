const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscription.controller');
const { authenticate } = require('../middlewares/auth');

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
router.post('/paystack/initialize', authenticate, (req, res) =>
  subscriptionController.initializePayment(req, res)
);

/**
 * @route   POST /api/v1/subscription/paystack/verify
 * @desc    Verify Paystack payment by reference and upgrade company immediately
 * @access  Private (Authenticated company users)
 */
router.post('/paystack/verify', authenticate, (req, res) =>
  subscriptionController.verifyPayment(req, res)
);

module.exports = router;
