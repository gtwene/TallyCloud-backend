const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');
const { authenticate, authorize } = require('../middlewares/auth');
const { checkProductLimit } = require('../middlewares/planLimits');
const validate = require('../middlewares/validate');
const {
  createProductValidator,
  updateProductValidator,
  productIdValidator,
  getProductsQueryValidator
} = require('../validators/product.validator');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/v1/products/stock/low
 * @desc    Get low stock products
 * @access  Private (All authenticated users)
 */
router.get('/stock/low', productController.getLowStockProducts);

/**
 * @route   GET /api/v1/products/barcode/:barcode
 * @desc    Get product by barcode
 * @access  Private (All authenticated users)
 */
router.get('/barcode/:barcode', productController.getProductByBarcode);

/**
 * @route   POST /api/v1/products
 * @desc    Create a new product
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER)
 */
router.post(
  '/',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER'),
  checkProductLimit,
  createProductValidator,
  validate,
  productController.createProduct
);

/**
 * @route   GET /api/v1/products
 * @desc    Get all products with filters
 * @access  Private (All authenticated users)
 */
router.get(
  '/',
  getProductsQueryValidator,
  validate,
  productController.getAllProducts
);

/**
 * @route   GET /api/v1/products/:id
 * @desc    Get product by ID
 * @access  Private (All authenticated users)
 */
router.get(
  '/:id',
  productIdValidator,
  validate,
  productController.getProductById
);

/**
 * @route   PUT /api/v1/products/:id
 * @desc    Update product
 * @access  Private (SUPER_ADMIN, ADMIN, MANAGER)
 */
router.put(
  '/:id',
  authorize('SUPER_ADMIN', 'ADMIN', 'MANAGER'),
  updateProductValidator,
  validate,
  productController.updateProduct
);

/**
 * @route   DELETE /api/v1/products/:id
 * @desc    Delete product
 * @access  Private (SUPER_ADMIN, ADMIN)
 */
router.delete(
  '/:id',
  authorize('SUPER_ADMIN', 'ADMIN'),
  productIdValidator,
  validate,
  productController.deleteProduct
);

module.exports = router;