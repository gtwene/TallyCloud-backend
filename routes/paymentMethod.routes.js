const express = require('express');
const router = express.Router();
const paymentMethodController = require('../controllers/paymentMethod.controller');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const {
  createPaymentMethodValidator,
  updatePaymentMethodValidator,
  paymentMethodIdValidator
} = require('../validators/paymentMethod.validator');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/v1/payment-methods/templates/all
 * @desc    Get payment method templates
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.get(
  '/templates/all',
  authorize('SUPER_ADMIN', 'ADMIN'),
  paymentMethodController.getPaymentMethodTemplates
);

/**
 * @route   POST /api/v1/payment-methods
 * @desc    Create a new payment method
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.post(
  '/',
  authorize('SUPER_ADMIN', 'ADMIN'),
  createPaymentMethodValidator,
  validate,
  paymentMethodController.createPaymentMethod
);

/**
 * @route   GET /api/v1/payment-methods
 * @desc    Get all payment methods
 * @access  Private (All authenticated users)
 */
router.get('/', paymentMethodController.getAllPaymentMethods);

/**
 * @route   GET /api/v1/payment-methods/:id
 * @desc    Get payment method by ID
 * @access  Private (All authenticated users)
 */
router.get(
  '/:id',
  paymentMethodIdValidator,
  validate,
  paymentMethodController.getPaymentMethodById
);

/**
 * @route   PUT /api/v1/payment-methods/:id
 * @desc    Update payment method
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.put(
  '/:id',
  authorize('SUPER_ADMIN', 'ADMIN'),
  updatePaymentMethodValidator,
  validate,
  paymentMethodController.updatePaymentMethod
);

/**
 * @route   DELETE /api/v1/payment-methods/:id
 * @desc    Delete payment method
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.delete(
  '/:id',
  authorize('SUPER_ADMIN', 'ADMIN'),
  paymentMethodIdValidator,
  validate,
  paymentMethodController.deletePaymentMethod
);

module.exports = router;
