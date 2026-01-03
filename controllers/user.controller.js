const userService = require('../services/user.service');
const { successResponse, errorResponse } = require('../utils/response');

class UserController {
  /**
   * Create new user
   * POST /api/v1/users
   */
  async createUser(req, res) {
    try {
      const user = await userService.createUser(req.body);
      
      return successResponse(res, 201, 'User created successfully', { user });
    } catch (error) {
      console.error('Create user error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get all users
   * GET /api/v1/users
   */
  async getAllUsers(req, res) {
    try {
      const { page, limit, search, roleId, isActive } = req.query;
      
      const result = await userService.getAllUsers({
        page,
        limit,
        search,
        roleId,
        isActive
      });
      
      return successResponse(res, 200, 'Users retrieved successfully', result);
    } catch (error) {
      console.error('Get users error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get user by ID
   * GET /api/v1/users/:id
   */
  async getUserById(req, res) {
    try {
      const user = await userService.getUserById(req.params.id);
      
      return successResponse(res, 200, 'User retrieved successfully', { user });
    } catch (error) {
      console.error('Get user error:', error);
      return errorResponse(res, 404, error.message);
    }
  }

  /**
   * Update user
   * PUT /api/v1/users/:id
   */
  async updateUser(req, res) {
    try {
      const user = await userService.updateUser(req.params.id, req.body);
      
      return successResponse(res, 200, 'User updated successfully', { user });
    } catch (error) {
      console.error('Update user error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Delete user
   * DELETE /api/v1/users/:id
   */
  async deleteUser(req, res) {
    try {
      await userService.deleteUser(req.params.id);
      
      return successResponse(res, 200, 'User deleted successfully');
    } catch (error) {
      console.error('Delete user error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Toggle user active status
   * PATCH /api/v1/users/:id/toggle-status
   */
  async toggleUserStatus(req, res) {
    try {
      const user = await userService.toggleUserStatus(req.params.id);
      
      return successResponse(
        res, 
        200, 
        `User ${user.isActive ? 'activated' : 'deactivated'} successfully`, 
        { user }
      );
    } catch (error) {
      console.error('Toggle user status error:', error);
      return errorResponse(res, 400, error.message);
    }
  }
}

module.exports = new UserController();