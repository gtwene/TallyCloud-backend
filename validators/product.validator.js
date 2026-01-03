const { body, param, query } = require('express-validator');

/**
 * Validation rules for creating a product
 */
const createProductValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Product name is required')
    .isLength({ min: 2, max: 200 })
    .withMessage('Product name must be between 2 and 200 characters'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),
  
  body('sku')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('SKU must not exceed 100 characters'),
  
  body('barcode')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Barcode must not exceed 100 characters'),
  
  body('categoryId')
    .notEmpty()
    .withMessage('Category ID is required')
    .isUUID()
    .withMessage('Invalid category ID format'),
  
  body('basePrice')
    .notEmpty()
    .withMessage('Base price is required')
    .isFloat({ min: 0 })
    .withMessage('Base price must be a positive number'),
  
  body('costPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Cost price must be a positive number'),
  
  body('sellingPrice')
    .notEmpty()
    .withMessage('Selling price is required')
    .isFloat({ min: 0 })
    .withMessage('Selling price must be a positive number'),
  
  body('hasVariants')
    .optional()
    .isBoolean()
    .withMessage('hasVariants must be a boolean'),
  
  body('trackInventory')
    .optional()
    .isBoolean()
    .withMessage('trackInventory must be a boolean'),
  
  body('currentStock')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Current stock must be a positive integer'),
  
  body('minStock')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Minimum stock must be a positive integer'),
  
  body('maxStock')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Maximum stock must be a positive integer'),
  
  body('reorderPoint')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Reorder point must be a positive integer'),
  
  body('reorderQty')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Reorder quantity must be a positive integer'),
  
  body('unit')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Unit must not exceed 50 characters'),
  
  body('weight')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Weight must be a positive number'),
  
  body('taxable')
    .optional()
    .isBoolean()
    .withMessage('taxable must be a boolean'),
  
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
  
  body('isFeatured')
    .optional()
    .isBoolean()
    .withMessage('isFeatured must be a boolean'),
  
  body('image')
    .optional()
    .trim()
    .isURL()
    .withMessage('Image must be a valid URL'),
  
  body('images')
    .optional()
    .isArray()
    .withMessage('Images must be an array')
];

/**
 * Validation rules for updating a product
 */
const updateProductValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid product ID format'),
  
  ...createProductValidator.slice(0, -1).map(validator => {
    // Make all fields optional for update
    const newValidator = validator.optional();
    return newValidator;
  })
];

/**
 * Validation rules for product ID parameter
 */
const productIdValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid product ID format')
];

/**
 * Validation rules for query parameters
 */
const getProductsQueryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  query('search')
    .optional()
    .trim(),
  
  query('categoryId')
    .optional()
    .isUUID()
    .withMessage('Invalid category ID format'),
  
  query('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
  
  query('isFeatured')
    .optional()
    .isBoolean()
    .withMessage('isFeatured must be a boolean'),
  
  query('trackInventory')
    .optional()
    .isBoolean()
    .withMessage('trackInventory must be a boolean'),
  
  query('lowStock')
    .optional()
    .isBoolean()
    .withMessage('lowStock must be a boolean')
];

module.exports = {
  createProductValidator,
  updateProductValidator,
  productIdValidator,
  getProductsQueryValidator
};