const { body, param, query } = require('express-validator');

/**
 * Validation rules for creating a sale
 */
const createSaleValidator = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('Items array is required and must contain at least one item'),
  
  body('items.*.productId')
    .notEmpty()
    .withMessage('Product ID is required for each item')
    .isUUID()
    .withMessage('Product ID must be a valid UUID'),
  
  body('items.*.productVariantId')
    .optional()
    .isUUID()
    .withMessage('Product variant ID must be a valid UUID'),
  
  body('items.*.quantity')
    .notEmpty()
    .withMessage('Quantity is required for each item')
    .isInt({ min: 1 })
    .withMessage('Quantity must be at least 1'),
  
  body('items.*.unitPrice')
    .notEmpty()
    .withMessage('Unit price is required for each item')
    .isFloat({ min: 0 })
    .withMessage('Unit price must be a positive number'),
  
  body('payments')
    .isArray({ min: 1 })
    .withMessage('Payments array is required and must contain at least one payment'),
  
  body('payments.*.paymentMethodId')
    .notEmpty()
    .withMessage('Payment method ID is required for each payment')
    .isUUID()
    .withMessage('Payment method ID must be a valid UUID'),
  
  body('payments.*.amount')
    .notEmpty()
    .withMessage('Payment amount is required')
    .isFloat({ min: 0 })
    .withMessage('Payment amount must be a positive number'),
  
  body('payments.*.reference')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Payment reference must not exceed 200 characters'),
  
  body('payments.*.notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Payment notes must not exceed 500 characters'),
  
  body('discountRuleId')
    .optional()
    .isUUID()
    .withMessage('Discount rule ID must be a valid UUID'),
  
  body('manualDiscount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Manual discount must be a positive number'),
  
  body('tipAmount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Tip amount must be a positive number'),
  
  body('customerName')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Customer name must not exceed 200 characters'),
  
  body('customerPhone')
    .optional()
    .trim()
    .isMobilePhone()
    .withMessage('Invalid customer phone number'),
  
  body('customerEmail')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Invalid customer email')
    .normalizeEmail(),
  
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes must not exceed 1000 characters')
];

/**
 * Validation rules for sale ID parameter
 */
const saleIdValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid sale ID format')
];

/**
 * Validation rules for query parameters
 */
const getSalesQueryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid ISO date'),
  
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid ISO date'),
  
  query('cashierId')
    .optional()
    .isUUID()
    .withMessage('Invalid cashier ID format'),
  
  query('paymentStatus')
    .optional()
    .isIn(['COMPLETED', 'PENDING', 'REFUNDED', 'PARTIAL'])
    .withMessage('Invalid payment status'),
  
  query('search')
    .optional()
    .trim()
];

module.exports = {
  createSaleValidator,
  saleIdValidator,
  getSalesQueryValidator
};