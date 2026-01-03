const express = require('express');
const router = express.Router();
const cashDrawerController = require('../controllers/cashDrawer.controller');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const {
  openCashDrawerValidator,
  closeCashDrawerValidator,
  cashInOutValidator,
  getCashDrawerLogsQueryValidator
} = require('../validators/cashDrawer.validator');

// All routes require authentication
router.use(authenticate);

/**
 * @route   POST /api/v1/cash-drawer/open
 * @desc    Open cash drawer (start shift)
 * @access  Private (All authenticated users)
 */
router.post(
  '/open',
  openCashDrawerValidator,
  validate,
  cashDrawerController.openCashDrawer
);

/**
 * @route   POST /api/v1/cash-drawer/close
 * @desc    Close cash drawer (end shift)
 * @access  Private (All authenticated users)
 */
router.post(
  '/close',
  closeCashDrawerValidator,
  validate,
  cashDrawerController.closeCashDrawer
);

/**
 * @route   POST /api/v1/cash-drawer/cash-movement
 * @desc    Add or remove cash from drawer
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER, CASHIER)
 */
router.post(
  '/cash-movement',
  cashInOutValidator,
  validate,
  cashDrawerController.cashInOut
);

/**
 * @route   GET /api/v1/cash-drawer/logs
 * @desc    Get cash drawer logs
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER)
 */
router.get(
  '/logs',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER'),
  getCashDrawerLogsQueryValidator,
  validate,
  cashDrawerController.getCashDrawerLogs
);

/**
 * @route   GET /api/v1/cash-drawer/shift-summary
 * @desc    Get current shift summary
 * @access  Private (All authenticated users - own shift)
 */
router.get(
  '/shift-summary',
  cashDrawerController.getCurrentShiftSummary
);

/**
 * @route   GET /api/v1/cash-drawer/status
 * @desc    Get drawer status (open/closed)
 * @access  Private (All authenticated users)
 */
router.get(
  '/status',
  cashDrawerController.getDrawerStatus
);

module.exports = router;