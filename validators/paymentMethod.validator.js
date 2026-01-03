const { body, param } = require('express-validator');

/**
 * Validation rules for creating a payment method
 */
const createPaymentMethodValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Payment method name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Payment method name must be between 2 and 100 characters')
    .isUppercase()
    .withMessage('Payment method name must be uppercase (e.g., MOBILE_MONEY)'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must not exceed 500 characters'),
  
  body('icon')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Icon must not exceed 100 characters'),
  
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
  
  body('sortOrder')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Sort order must be a positive integer'),
  
  body('requiresReference')
    .optional()
    .isBoolean()
    .withMessage('requiresReference must be a boolean'),
  
  body('config')
    .optional()
    .isObject()
    .withMessage('Config must be a valid JSON object')
];

/**
 * Validation rules for updating a payment method
 */
const updatePaymentMethodValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid payment method ID format'),
  
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Payment method name must be between 2 and 100 characters')
    .isUppercase()
    .withMessage('Payment method name must be uppercase'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must not exceed 500 characters'),
  
  body('icon')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Icon must not exceed 100 characters'),
  
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
  
  body('sortOrder')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Sort order must be a positive integer'),
  
  body('requiresReference')
    .optional()
    .isBoolean()
    .withMessage('requiresReference must be a boolean'),
  
  body('config')
    .optional()
    .isObject()
    .withMessage('Config must be a valid JSON object')
];

/**
 * Validation rules for payment method ID parameter
 */
const paymentMethodIdValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid payment method ID format')
];

module.exports = {
  createPaymentMethodValidator,
  updatePaymentMethodValidator,
  paymentMethodIdValidator
};