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

      // If user is ADMIN, filter out SUPER_ADMIN users
      let filteredUsers = result.users;
      let filteredTotal = result.pagination.total;

      if (req.user.role.name === 'ADMIN') {
        filteredUsers = result.users.filter(user => user.role.name !== 'SUPER_ADMIN');
        filteredTotal = filteredUsers.length;
      }
      
      return successResponse(res, 200, 'Users retrieved successfully', {
        users: filteredUsers,
        pagination: {
          ...result.pagination,
          total: filteredTotal,
          pages: Math.ceil(filteredTotal / result.pagination.limit)
        }
      });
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
      // Check if target user is SUPER_ADMIN
      const targetUser = await userService.getUserById(req.params.id);
      
      // Prevent ADMIN from updating SUPER_ADMIN
      if (req.user.role.name === 'ADMIN' && targetUser.role.name === 'SUPER_ADMIN') {
        return errorResponse(res, 403, 'You cannot modify SUPER_ADMIN users');
      }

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
      // Check if target user is SUPER_ADMIN
      const targetUser = await userService.getUserById(req.params.id);
      
      // Prevent ADMIN from deleting SUPER_ADMIN
      if (req.user.role.name === 'ADMIN' && targetUser.role.name === 'SUPER_ADMIN') {
        return errorResponse(res, 403, 'You cannot delete SUPER_ADMIN users');
      }

      // Prevent users from deleting themselves
      if (req.user.id === req.params.id) {
        return errorResponse(res, 403, 'You cannot delete your own account');
      }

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
      // Check if target user is SUPER_ADMIN
      const targetUser = await userService.getUserById(req.params.id);
      
      // Prevent ADMIN from toggling SUPER_ADMIN status
      if (req.user.role.name === 'ADMIN' && targetUser.role.name === 'SUPER_ADMIN') {
        return errorResponse(res, 403, 'You cannot modify SUPER_ADMIN users');
      }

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

  /**
   * Change user password
   * PATCH /api/v1/users/:id/change-password
   */
  async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;

      // Users can only change their own password unless they're SUPER_ADMIN
      if (req.user.id !== req.params.id && req.user.role.name !== 'SUPER_ADMIN') {
        return errorResponse(res, 403, 'You can only change your own password');
      }

      const result = await userService.changePassword(req.params.id, currentPassword, newPassword);
      
      return successResponse(res, 200, result.message);
    } catch (error) {
      console.error('Change password error:', error);
      return errorResponse(res, 400, error.message);
    }
  }
}

module.exports = new UserController();