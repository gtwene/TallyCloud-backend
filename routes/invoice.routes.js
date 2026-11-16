const express = require('express');
const router = express.Router();
const invoiceController = require('../controllers/invoice.controller');
const { authenticate } = require('../middlewares/auth.js');
const { checkPlanFeature } = require('../middlewares/planLimits');

/**
 * Invoice Routes
 * All routes require authentication and AI Invoice Extraction feature
 */

// Extract invoice data from photo
router.post(
  '/extract',
  authenticate,
  checkPlanFeature('invoiceExtraction', 'AI Invoice Extraction'),
  invoiceController.extractInvoice
);

// Save extracted invoice to inventory
router.post(
  '/save',
  authenticate,
  checkPlanFeature('invoiceExtraction', 'AI Invoice Extraction'),
  invoiceController.saveInvoice
);

module.exports = router;