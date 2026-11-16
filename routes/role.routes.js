const express = require('express');
const router = express.Router();
const roleController = require('../controllers/role.controller');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const {
  createRoleValidator,
  updateRoleValidator,
  roleIdValidator
} = require('../validators/role.validator');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/v1/roles/permissions/available
 * @desc    Get all available permissions
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.get(
  '/permissions/available',
  authorize('SUPER_ADMIN', 'ADMIN'),
  roleController.getAvailablePermissions
);

/**
 * @route   POST /api/v1/roles
 * @desc    Create a new role
 * @access  Private (SUPER_ADMIN)
 */
router.post(
  '/',
  authorize('SUPER_ADMIN'),
  createRoleValidator,
  validate,
  roleController.createRole
);

/**
 * @route   GET /api/v1/roles
 * @desc    Get all roles with pagination (ADMIN sees company-assignable roles, SUPER_ADMIN sees all)
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.get(
  '/',
  authorize('SUPER_ADMIN', 'ADMIN'),
  roleController.getAllRoles
);

/**
 * @route   GET /api/v1/roles/:id
 * @desc    Get role by ID
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.get(
  '/:id',
  authorize('SUPER_ADMIN', 'ADMIN'),
  roleIdValidator,
  validate,
  roleController.getRoleById
);

/**
 * @route   PUT /api/v1/roles/:id
 * @desc    Update role
 * @access  Private (SUPER_ADMIN)
 */
router.put(
  '/:id',
  authorize('SUPER_ADMIN'),
  updateRoleValidator,
  validate,
  roleController.updateRole
);

/**
 * @route   DELETE /api/v1/roles/:id
 * @desc    Delete role
 * @access  Private (SUPER_ADMIN)
 */
router.delete(
  '/:id',
  authorize('SUPER_ADMIN'),
  roleIdValidator,
  validate,
  roleController.deleteRole
);

module.exports = router;
