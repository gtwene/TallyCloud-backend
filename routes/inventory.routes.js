const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventory.controller');
const { authenticate, authorize } = require('../middlewares/auth');
const { checkPlanFeature } = require('../middlewares/planLimits');
const validate = require('../middlewares/validate');
const {
  stockAdjustmentValidator,
  getInventoryLogsQueryValidator
} = require('../validators/inventory.validator');

// All routes require authentication
router.use(authenticate);

/**
 * @route   POST /api/v1/inventory/adjust
 * @desc    Adjust product stock (in/out/adjustment/damaged/expired/returned)
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER)
 */
router.post(
  '/adjust',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER'),
  stockAdjustmentValidator,
  validate,
  inventoryController.adjustStock
);

/**
 * @route   POST /api/v1/inventory/bulk-stock-in
 * @desc    Bulk stock-in from invoice extraction
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER)
 */
router.post(
  '/bulk-stock-in',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER'),
  checkPlanFeature('invoiceExtraction', 'AI Invoice Extraction'),
  inventoryController.bulkStockIn
);

/**
 * @route   GET /api/v1/inventory/logs
 * @desc    Get inventory logs with filters
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER)
 */
router.get(
  '/logs',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER'),
  getInventoryLogsQueryValidator,
  validate,
  inventoryController.getInventoryLogs
);

/**
 * @route   GET /api/v1/inventory/summary
 * @desc    Get inventory summary/statistics
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER)
 */
router.get(
  '/summary',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER'),
  inventoryController.getInventorySummary
);

/**
 * @route   GET /api/v1/inventory/reorder
 * @desc    Get products needing reorder
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER)
 */
router.get(
  '/reorder',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER'),
  inventoryController.getProductsNeedingReorder
);

/**
 * @route   GET /api/v1/inventory/movement
 * @desc    Get stock movement report
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER)
 */
router.get(
  '/movement',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER'),
  inventoryController.getStockMovementReport
);

module.exports = router;