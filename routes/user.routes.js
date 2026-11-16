const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middlewares/auth');
const { checkUserLimit } = require('../middlewares/planLimits');
const validate = require('../middlewares/validate');
const {
  createUserValidator,
  updateUserValidator,
  userIdValidator,
  getUsersQueryValidator
} = require('../validators/user.validator');

// All routes require authentication
router.use(authenticate);

/**
 * @route   POST /api/v1/users
 * @desc    Create a new user
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.post(
  '/',
  authorize('SUPER_ADMIN', 'ADMIN'),
  checkUserLimit,
  createUserValidator,
  validate,
  userController.createUser
);

/**
 * @route   GET /api/v1/users
 * @desc    Get all users with filters
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER)
 */
router.get(
  '/',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER'),
  getUsersQueryValidator,
  validate,
  userController.getAllUsers
);

/**
 * @route   GET /api/v1/users/:id
 * @desc    Get user by ID
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER)
 */
router.get(
  '/:id',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER'),
  userIdValidator,
  validate,
  userController.getUserById
);

/**
 * @route   PUT /api/v1/users/:id
 * @desc    Update user
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.put(
  '/:id',
  authorize('SUPER_ADMIN', 'ADMIN'),
  updateUserValidator,
  validate,
  userController.updateUser
);

/**
 * @route   DELETE /api/v1/users/:id
 * @desc    Delete user
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.delete(
  '/:id',
  authorize('SUPER_ADMIN', 'ADMIN'),
  userIdValidator,
  validate,
  userController.deleteUser
);

/**
 * @route   PATCH /api/v1/users/:id/toggle-status
 * @desc    Toggle user active status
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.patch(
  '/:id/toggle-status',
  authorize('SUPER_ADMIN', 'ADMIN'),
  userIdValidator,
  validate,
  userController.toggleUserStatus
);

/**
 * @route   PATCH /api/v1/users/:id/change-password
 * @desc    Change user password
 * @access  Private (Authenticated user - own password only)
 */
router.patch(
  '/:id/change-password',
  userController.changePassword
);

module.exports = router;