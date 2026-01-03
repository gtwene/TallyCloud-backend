const productService = require('../services/product.service');
const { successResponse, errorResponse } = require('../utils/response');

class ProductController {
  /**
   * Create new product
   * POST /api/v1/products
   */
  async createProduct(req, res) {
    try {
      const product = await productService.createProduct(req.body, req.user.id);
      
      return successResponse(res, 201, 'Product created successfully', { product });
    } catch (error) {
      console.error('Create product error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get all products
   * GET /api/v1/products
   */
  async getAllProducts(req, res) {
    try {
      const { page, limit, search, categoryId, isActive, isFeatured, trackInventory, lowStock } = req.query;
      
      const result = await productService.getAllProducts({
        page,
        limit,
        search,
        categoryId,
        isActive,
        isFeatured,
        trackInventory,
        lowStock
      });
      
      return successResponse(res, 200, 'Products retrieved successfully', result);
    } catch (error) {
      console.error('Get products error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get product by ID
   * GET /api/v1/products/:id
   */
  async getProductById(req, res) {
    try {
      const product = await productService.getProductById(req.params.id);
      
      return successResponse(res, 200, 'Product retrieved successfully', { product });
    } catch (error) {
      console.error('Get product error:', error);
      return errorResponse(res, 404, error.message);
    }
  }

  /**
   * Update product
   * PUT /api/v1/products/:id
   */
  async updateProduct(req, res) {
    try {
      const product = await productService.updateProduct(req.params.id, req.body);
      
      return successResponse(res, 200, 'Product updated successfully', { product });
    } catch (error) {
      console.error('Update product error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Delete product
   * DELETE /api/v1/products/:id
   */
  async deleteProduct(req, res) {
    try {
      await productService.deleteProduct(req.params.id);
      
      return successResponse(res, 200, 'Product deleted successfully');
    } catch (error) {
      console.error('Delete product error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get product by barcode
   * GET /api/v1/products/barcode/:barcode
   */
  async getProductByBarcode(req, res) {
    try {
      const product = await productService.getProductByBarcode(req.params.barcode);
      
      return successResponse(res, 200, 'Product retrieved successfully', { product });
    } catch (error) {
      console.error('Get product by barcode error:', error);
      return errorResponse(res, 404, error.message);
    }
  }

  /**
   * Get low stock products
   * GET /api/v1/products/stock/low
   */
  async getLowStockProducts(req, res) {
    try {
      const products = await productService.getLowStockProducts();
      
      return successResponse(res, 200, 'Low stock products retrieved successfully', { products });
    } catch (error) {
      console.error('Get low stock products error:', error);
      return errorResponse(res, 500, error.message);
    }
  }
}

module.exports = new ProductController();