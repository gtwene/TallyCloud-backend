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

// All routes require authentication and SUPER_ADMIN role
router.use(authenticate);
router.use(authorize('SUPER_ADMIN'));

/**
 * @route   GET /api/v1/roles/permissions/available
 * @desc    Get all available permissions
 * @access  Private (SUPER_ADMIN)
 */
router.get('/permissions/available', roleController.getAvailablePermissions);

/**
 * @route   POST /api/v1/roles
 * @desc    Create a new role
 * @access  Private (SUPER_ADMIN)
 */
router.post(
  '/',
  createRoleValidator,
  validate,
  roleController.createRole
);

/**
 * @route   GET /api/v1/roles
 * @desc    Get all roles with pagination
 * @access  Private (SUPER_ADMIN)
 */
router.get('/', roleController.getAllRoles);

/**
 * @route   GET /api/v1/roles/:id
 * @desc    Get role by ID
 * @access  Private (SUPER_ADMIN)
 */
router.get(
  '/:id',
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
  roleIdValidator,
  validate,
  roleController.deleteRole
);

module.exports = router;