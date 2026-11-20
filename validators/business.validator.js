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
    .custom((value) => {
      // Accept URL or base64 data URL
      if (value.startsWith('data:image/')) {
        return true; // base64 image
      }
      if (value.startsWith('http://') || value.startsWith('https://')) {
        return true; // URL
      }
      throw new Error('Logo must be a valid URL or base64 image');
    })
    .withMessage('Logo must be a valid URL or base64 image'),
  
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
  
  // Tax Settings
  body('enableTax')
    .optional()
    .isBoolean()
    .withMessage('enableTax must be a boolean'),
  
  body('taxName')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Tax name must not exceed 100 characters'),
  
  body('taxRate')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Tax rate must be between 0 and 100'),
  
  body('taxRegistrationNumber')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Tax registration number must not exceed 100 characters'),
  
  body('includeTaxInPrice')
    .optional()
    .isBoolean()
    .withMessage('includeTaxInPrice must be a boolean'),
  
  // Receipt Settings
  body('receiptHeader')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Receipt header must not exceed 500 characters'),
  
  body('receiptFooter')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Receipt footer must not exceed 500 characters'),
  
  body('showLogoOnReceipt')
    .optional()
    .isBoolean()
    .withMessage('showLogoOnReceipt must be a boolean'),
  
  body('showBarcodeOnReceipt')
    .optional()
    .isBoolean()
    .withMessage('showBarcodeOnReceipt must be a boolean'),
  
  body('autoPrintReceipt')
    .optional()
    .isBoolean()
    .withMessage('autoPrintReceipt must be a boolean'),

  body('enableAdminSaleSms')
    .optional()
    .isBoolean()
    .withMessage('enableAdminSaleSms must be a boolean'),

  body('enableAdminSaleEmail')
    .optional()
    .isBoolean()
    .withMessage('enableAdminSaleEmail must be a boolean'),

  body('enableCustomerSmsReceipt')
    .optional()
    .isBoolean()
    .withMessage('enableCustomerSmsReceipt must be a boolean'),

  body('enableCustomerEmailReceipt')
    .optional()
    .isBoolean()
    .withMessage('enableCustomerEmailReceipt must be a boolean'),

  body('adminAlertPhone')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 50 })
    .withMessage('Admin alert phone must not exceed 50 characters'),

  body('adminAlertEmail')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isEmail()
    .withMessage('Invalid admin alert email address'),
  
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean')
];

module.exports = {
  updateBusinessConfigValidator
};




