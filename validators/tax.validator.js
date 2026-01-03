const { body, param } = require('express-validator');

/**
 * Validation rules for creating a tax rule
 */
const createTaxRuleValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Tax rule name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Tax rule name must be between 2 and 100 characters'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must not exceed 500 characters'),
  
  body('taxType')
    .notEmpty()
    .withMessage('Tax type is required')
    .isIn(['VAT', 'SALES_TAX', 'NHIL', 'GETFUND', 'COVID_LEVY', 'CUSTOM', 'OTHER'])
    .withMessage('Invalid tax type'),
  
  body('rate')
    .notEmpty()
    .withMessage('Tax rate is required')
    .isFloat({ min: 0, max: 100 })
    .withMessage('Tax rate must be between 0 and 100'),
  
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
  
  body('applyToAll')
    .optional()
    .isBoolean()
    .withMessage('applyToAll must be a boolean')
];

/**
 * Validation rules for updating a tax rule
 */
const updateTaxRuleValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid tax rule ID format'),
  
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Tax rule name must be between 2 and 100 characters'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must not exceed 500 characters'),
  
  body('taxType')
    .optional()
    .isIn(['VAT', 'SALES_TAX', 'NHIL', 'GETFUND', 'COVID_LEVY', 'CUSTOM', 'OTHER'])
    .withMessage('Invalid tax type'),
  
  body('rate')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Tax rate must be between 0 and 100'),
  
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
  
  body('applyToAll')
    .optional()
    .isBoolean()
    .withMessage('applyToAll must be a boolean')
];

/**
 * Validation rules for tax rule ID parameter
 */
const taxRuleIdValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid tax rule ID format')
];

/**
 * Validation rules for assigning tax to products
 */
const assignTaxToProductsValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid tax rule ID format'),
  
  body('productIds')
    .isArray({ min: 1 })
    .withMessage('Product IDs must be an array with at least one product'),
  
  body('productIds.*')
    .isUUID()
    .withMessage('Each product ID must be a valid UUID')
];

module.exports = {
  createTaxRuleValidator,
  updateTaxRuleValidator,
  taxRuleIdValidator,
  assignTaxToProductsValidator
};