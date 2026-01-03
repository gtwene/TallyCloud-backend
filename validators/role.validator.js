const { body, param } = require('express-validator');

/**
 * Validation rules for creating a role
 */
const createRoleValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Role name is required')
    .isLength({ min: 2 })
    .withMessage('Role name must be at least 2 characters')
    .matches(/^[A-Z_]+$/)
    .withMessage('Role name must be uppercase with underscores only (e.g., STORE_MANAGER)'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must not exceed 500 characters'),
  
  body('permissions')
    .isArray({ min: 1 })
    .withMessage('Permissions must be an array with at least one permission'),
  
  body('permissions.*')
    .isString()
    .withMessage('Each permission must be a string')
];

/**
 * Validation rules for updating a role
 */
const updateRoleValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid role ID format'),
  
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2 })
    .withMessage('Role name must be at least 2 characters')
    .matches(/^[A-Z_]+$/)
    .withMessage('Role name must be uppercase with underscores only'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must not exceed 500 characters'),
  
  body('permissions')
    .optional()
    .isArray({ min: 1 })
    .withMessage('Permissions must be an array with at least one permission'),
  
  body('permissions.*')
    .optional()
    .isString()
    .withMessage('Each permission must be a string')
];

/**
 * Validation rules for role ID parameter
 */
const roleIdValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid role ID format')
];

module.exports = {
  createRoleValidator,
  updateRoleValidator,
  roleIdValidator
};