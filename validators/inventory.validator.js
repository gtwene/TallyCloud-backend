const { body, param, query } = require('express-validator');

/**
 * Validation rules for stock adjustment
 */
const stockAdjustmentValidator = [
  body('productId')
    .notEmpty()
    .withMessage('Product ID is required')
    .isUUID()
    .withMessage('Product ID must be a valid UUID'),
  
  body('actionType')
    .notEmpty()
    .withMessage('Action type is required')
    .isIn(['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT', 'DAMAGED', 'EXPIRED', 'RETURNED'])
    .withMessage('Invalid action type'),
  
  body('quantity')
    .notEmpty()
    .withMessage('Quantity is required')
    .isInt({ min: 1 })
    .withMessage('Quantity must be at least 1'),
  
  body('reason')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Reason must not exceed 200 characters'),
  
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes must not exceed 1000 characters')
];

/**
 * Validation rules for inventory log query
 */
const getInventoryLogsQueryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  query('productId')
    .optional()
    .isUUID()
    .withMessage('Invalid product ID format'),
  
  query('actionType')
    .optional()
    .isIn(['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT', 'DAMAGED', 'EXPIRED', 'RETURNED'])
    .withMessage('Invalid action type'),
  
  query('userId')
    .optional()
    .isUUID()
    .withMessage('Invalid user ID format'),
  
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid ISO date'),
  
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid ISO date')
];

module.exports = {
  stockAdjustmentValidator,
  getInventoryLogsQueryValidator
};