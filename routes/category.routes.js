const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/category.controller');
const { authenticate, authorize, checkPermission } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const {
  createCategoryValidator,
  updateCategoryValidator,
  categoryIdValidator
} = require('../validators/category.validator');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/v1/categories/tree/all
 * @desc    Get category tree (hierarchical)
 * @access  Private (All authenticated users)
 */
router.get('/tree/all', categoryController.getCategoryTree);

/**
 * @route   POST /api/v1/categories
 * @desc    Create a new category
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER)
 */
router.post(
  '/',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER'),
  createCategoryValidator,
  validate,
  categoryController.createCategory
);

/**
 * @route   GET /api/v1/categories
 * @desc    Get all categories
 * @access  Private (All authenticated users)
 */
router.get('/', categoryController.getAllCategories);

/**
 * @route   GET /api/v1/categories/:id
 * @desc    Get category by ID
 * @access  Private (All authenticated users)
 */
router.get(
  '/:id',
  categoryIdValidator,
  validate,
  categoryController.getCategoryById
);

/**
 * @route   PUT /api/v1/categories/:id
 * @desc    Update category
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER)
 */
router.put(
  '/:id',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER'),
  updateCategoryValidator,
  validate,
  categoryController.updateCategory
);

/**
 * @route   DELETE /api/v1/categories/:id
 * @desc    Delete category
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.delete(
  '/:id',
  authorize('SUPER_ADMIN', 'ADMIN'),
  categoryIdValidator,
  validate,
  categoryController.deleteCategory
);

module.exports = router;