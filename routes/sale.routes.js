const express = require('express');
const router = express.Router();
const saleController = require('../controllers/sale.controller');
const { authenticate, authorize } = require('../middlewares/auth');
const { checkMonthlySaleLimit } = require('../middlewares/planLimits');
const validate = require('../middlewares/validate');
const {
  createSaleValidator,
  saleIdValidator,
  getSalesQueryValidator
} = require('../validators/sale.validator');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/v1/sales/summary/stats
 * @desc    Get sales summary/statistics
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER, CASHIER)
 */
router.get(
  '/summary/stats',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CASHIER'),
  saleController.getSalesSummary
);

/**
 * @route   POST /api/v1/sales
 * @desc    Process a new sale
 * @access  Private (All authenticated users with process_sales permission)
 */
router.post(
  '/',
  checkMonthlySaleLimit,
  createSaleValidator,
  validate,
  saleController.processSale
);

/**
 * @route   GET /api/v1/sales
 * @desc    Get all sales with filters
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER, CASHIER)
 */
router.get(
  '/',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CASHIER'),
  getSalesQueryValidator,
  validate,
  saleController.getAllSales
);

/**
 * @route   GET /api/v1/sales/debts/summary
 * @desc    Get customer debts & credit book summary
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER, CASHIER)
 */
router.get(
  '/debts/summary',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CASHIER'),
  saleController.getDebtsSummary
);

/**
 * @route   GET /api/v1/sales/:id
 * @desc    Get sale by ID
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER, CASHIER - own sales)
 */
router.get(
  '/:id',
  saleIdValidator,
  validate,
  saleController.getSaleById
);

/**
 * @route   POST /api/v1/sales/:id/payments
 * @desc    Record repayment on an outstanding credit/partial sale
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER, CASHIER)
 */
router.post(
  '/:id/payments',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CASHIER'),
  saleIdValidator,
  validate,
  saleController.recordDebtPayment
);

module.exports = router;