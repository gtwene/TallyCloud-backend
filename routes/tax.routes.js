const express = require('express');
const router = express.Router();
const taxController = require('../controllers/tax.controller');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const {
  createTaxRuleValidator,
  updateTaxRuleValidator,
  taxRuleIdValidator,
  assignTaxToProductsValidator
} = require('../validators/tax.validator');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/v1/tax-rules/types/available
 * @desc    Get available tax types
 * @access  Private (All authenticated users)
 */
router.get('/types/available', taxController.getTaxTypes);

/**
 * @route   POST /api/v1/tax-rules/calculate
 * @desc    Calculate tax for a product
 * @access  Private (All authenticated users)
 */
router.post('/calculate', taxController.calculateProductTax);

/**
 * @route   POST /api/v1/tax-rules
 * @desc    Create a new tax rule
 * @access  Private (SUPER_ADMIN only)
 */
router.post(
  '/',
  authorize('SUPER_ADMIN'),
  createTaxRuleValidator,
  validate,
  taxController.createTaxRule
);

/**
 * @route   GET /api/v1/tax-rules
 * @desc    Get all tax rules
 * @access  Private (All authenticated users)
 */
router.get('/', taxController.getAllTaxRules);

/**
 * @route   GET /api/v1/tax-rules/:id
 * @desc    Get tax rule by ID
 * @access  Private (All authenticated users)
 */
router.get(
  '/:id',
  taxRuleIdValidator,
  validate,
  taxController.getTaxRuleById
);

/**
 * @route   PUT /api/v1/tax-rules/:id
 * @desc    Update tax rule
 * @access  Private (SUPER_ADMIN only)
 */
router.put(
  '/:id',
  authorize('SUPER_ADMIN'),
  updateTaxRuleValidator,
  validate,
  taxController.updateTaxRule
);

/**
 * @route   DELETE /api/v1/tax-rules/:id
 * @desc    Delete tax rule
 * @access  Private (SUPER_ADMIN only)
 */
router.delete(
  '/:id',
  authorize('SUPER_ADMIN'),
  taxRuleIdValidator,
  validate,
  taxController.deleteTaxRule
);

/**
 * @route   POST /api/v1/tax-rules/:id/assign
 * @desc    Assign tax rule to products
 * @access  Private (SUPER_ADMIN only)
 */
router.post(
  '/:id/assign',
  authorize('SUPER_ADMIN'),
  assignTaxToProductsValidator,
  validate,
  taxController.assignTaxToProducts
);

/**
 * @route   POST /api/v1/tax-rules/:id/remove
 * @desc    Remove tax rule from products
 * @access  Private (SUPER_ADMIN only)
 */
router.post(
  '/:id/remove',
  authorize('SUPER_ADMIN'),
  assignTaxToProductsValidator,
  validate,
  taxController.removeTaxFromProducts
);

module.exports = router;