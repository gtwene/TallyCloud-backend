const authService = require('../services/auth.service');
const { successResponse, errorResponse } = require('../utils/response');

class AuthController {
  /**
   * Register new user
   * POST /api/v1/auth/register
   */
  async register(req, res) {
    try {
      const result = await authService.register(req.body);
      
      return successResponse(res, 201, 'User registered successfully', result);
    } catch (error) {
      console.error('Register error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Login user
   * POST /api/v1/auth/login
   */
  async login(req, res) {
    try {
      const { username, password } = req.body;
      const result = await authService.login(username, password);
      
      return successResponse(res, 200, 'Login successful', result);
    } catch (error) {
      console.error('Login error:', error);
      return errorResponse(res, 401, error.message);
    }
  }

  /**
   * Get current user profile
   * GET /api/v1/auth/profile
   */
  async getProfile(req, res) {
    try {
      const user = await authService.getProfile(req.user.id);
      
      return successResponse(res, 200, 'Profile retrieved successfully', { user });
    } catch (error) {
      console.error('Get profile error:', error);
      return errorResponse(res, 404, error.message);
    }
  }

  /**
   * Change password
   * POST /api/v1/auth/change-password
   */
  async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;
      await authService.changePassword(req.user.id, currentPassword, newPassword);
      
      return successResponse(res, 200, 'Password changed successfully');
    } catch (error) {
      console.error('Change password error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Logout (client-side token removal)
   * POST /api/v1/auth/logout
   */
  async logout(req, res) {
    // Since we're using JWT, logout is handled client-side by removing the token
    // This endpoint is here for consistency and can be used for logging purposes
    return successResponse(res, 200, 'Logout successful');
  }
}

module.exports = new AuthController();