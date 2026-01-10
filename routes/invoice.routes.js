const express = require('express');
const router = express.Router();
const invoiceController = require('../controllers/invoice.controller');
const { authenticate } = require('../middlewares/auth.js');

/**
 * Invoice Routes
 * All routes require authentication
 */

// Extract invoice data from photo
router.post('/extract', authenticate, invoiceController.extractInvoice);

// Save extracted invoice to inventory
router.post('/save', authenticate, invoiceController.saveInvoice);

module.exports = router;