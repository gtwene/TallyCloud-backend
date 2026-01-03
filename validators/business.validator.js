const { body } = require('express-validator');

/**
 * Validation rules for updating business configuration
 */
const updateBusinessConfigValidator = [
  body('businessName')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Business name cannot be empty')
    .isLength({ min: 2, max: 200 })
    .withMessage('Business name must be between 2 and 200 characters'),
  
  body('businessType')
    .optional()
    .isIn([
      'COFFEE_SHOP',
      'BOBA_TEA',
      'SUPERMARKET',
      'PHARMACY',
      'RESTAURANT',
      'RETAIL',
      'GROCERY',
      'BAKERY',
      'OTHER'
    ])
    .withMessage('Invalid business type'),
  
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Invalid email format')
    .normalizeEmail(),
  
  body('phone')
    .optional()
    .trim()
    .isMobilePhone()
    .withMessage('Invalid phone number'),
  
  body('address')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Address must not exceed 500 characters'),
  
  body('city')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('City must not exceed 100 characters'),
  
  body('state')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('State must not exceed 100 characters'),
  
  body('country')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Country must not exceed 100 characters'),
  
  body('taxNumber')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Tax number must not exceed 50 characters'),
  
  body('logo')
    .optional()
    .trim()
    .isURL()
    .withMessage('Logo must be a valid URL'),
  
  body('currency')
    .optional()
    .isIn(['GHS', 'USD', 'EUR', 'GBP', 'NGN', 'ZAR'])
    .withMessage('Invalid currency code'),
  
  body('timezone')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Timezone must not exceed 100 characters'),
  
  body('dateFormat')
    .optional()
    .isIn(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'])
    .withMessage('Invalid date format'),
  
  body('timeFormat')
    .optional()
    .isIn(['12h', '24h'])
    .withMessage('Time format must be either 12h or 24h'),
  
  body('allowNegativeInventory')
    .optional()
    .isBoolean()
    .withMessage('allowNegativeInventory must be a boolean'),
  
  body('lowStockAlert')
    .optional()
    .isBoolean()
    .withMessage('lowStockAlert must be a boolean'),
  
  body('lowStockThreshold')
    .optional()
    .isInt({ min: 0 })
    .withMessage('lowStockThreshold must be a positive integer'),
  
  body('enableLoyaltyProgram')
    .optional()
    .isBoolean()
    .withMessage('enableLoyaltyProgram must be a boolean'),
  
  body('enableTipping')
    .optional()
    .isBoolean()
    .withMessage('enableTipping must be a boolean'),
  
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean')
];

module.exports = {
  updateBusinessConfigValidator
};