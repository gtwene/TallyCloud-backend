const categoryService = require('../services/category.service');
const { successResponse, errorResponse } = require('../utils/response');

class CategoryController {
  /**
   * Create new category
   * POST /api/v1/categories
   */
  async createCategory(req, res) {
    try {
      const category = await categoryService.createCategory(req.body);
      
      return successResponse(res, 201, 'Category created successfully', { category });
    } catch (error) {
      console.error('Create category error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get all categories
   * GET /api/v1/categories
   */
  async getAllCategories(req, res) {
    try {
      const { includeInactive, parentId } = req.query;
      
      const categories = await categoryService.getAllCategories({
        includeInactive: includeInactive === 'true',
        parentId
      });
      
      return successResponse(res, 200, 'Categories retrieved successfully', { categories });
    } catch (error) {
      console.error('Get categories error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get category by ID
   * GET /api/v1/categories/:id
   */
  async getCategoryById(req, res) {
    try {
      const category = await categoryService.getCategoryById(req.params.id);
      
      return successResponse(res, 200, 'Category retrieved successfully', { category });
    } catch (error) {
      console.error('Get category error:', error);
      return errorResponse(res, 404, error.message);
    }
  }

  /**
   * Update category
   * PUT /api/v1/categories/:id
   */
  async updateCategory(req, res) {
    try {
      const category = await categoryService.updateCategory(req.params.id, req.body);
      
      return successResponse(res, 200, 'Category updated successfully', { category });
    } catch (error) {
      console.error('Update category error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Delete category
   * DELETE /api/v1/categories/:id
   */
  async deleteCategory(req, res) {
    try {
      await categoryService.deleteCategory(req.params.id);
      
      return successResponse(res, 200, 'Category deleted successfully');
    } catch (error) {
      console.error('Delete category error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get category tree
   * GET /api/v1/categories/tree/all
   */
  async getCategoryTree(req, res) {
    try {
      const categories = await categoryService.getCategoryTree();
      
      return successResponse(res, 200, 'Category tree retrieved successfully', { categories });
    } catch (error) {
      console.error('Get category tree error:', error);
      return errorResponse(res, 500, error.message);
    }
  }
}

module.exports = new CategoryController();