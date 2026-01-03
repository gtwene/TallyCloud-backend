const { body, param, query } = require('express-validator');

/**
 * Validation rules for opening cash drawer
 */
const openCashDrawerValidator = [
  body('openingAmount')
    .notEmpty()
    .withMessage('Opening amount is required')
    .isFloat({ min: 0 })
    .withMessage('Opening amount must be a positive number'),
  
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes must not exceed 1000 characters')
];

/**
 * Validation rules for closing cash drawer
 */
const closeCashDrawerValidator = [
  body('closingAmount')
    .notEmpty()
    .withMessage('Closing amount is required')
    .isFloat({ min: 0 })
    .withMessage('Closing amount must be a positive number'),
  
  body('actualAmount')
    .notEmpty()
    .withMessage('Actual amount is required')
    .isFloat({ min: 0 })
    .withMessage('Actual amount must be a positive number'),
  
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes must not exceed 1000 characters')
];

/**
 * Validation rules for cash in/out
 */
const cashInOutValidator = [
  body('actionType')
    .notEmpty()
    .withMessage('Action type is required')
    .isIn(['CASH_IN', 'CASH_OUT'])
    .withMessage('Action type must be CASH_IN or CASH_OUT'),
  
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be greater than 0'),
  
  body('reason')
    .notEmpty()
    .withMessage('Reason is required')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Reason must be between 2 and 200 characters'),
  
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes must not exceed 1000 characters')
];

/**
 * Validation rules for cash drawer logs query
 */
const getCashDrawerLogsQueryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  query('userId')
    .optional()
    .isUUID()
    .withMessage('Invalid user ID format'),
  
  query('actionType')
    .optional()
    .isIn(['OPEN', 'CLOSE', 'CASH_IN', 'CASH_OUT'])
    .withMessage('Invalid action type'),
  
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
  openCashDrawerValidator,
  closeCashDrawerValidator,
  cashInOutValidator,
  getCashDrawerLogsQueryValidator
};