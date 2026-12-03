const authService = require('../services/auth.service');
const { successResponse, errorResponse } = require('../utils/response');

class AuthController {
  /**
   * Get public setup options for company registration
   * GET /api/v1/auth/setup-options
   */
  getSetupOptions(req, res) {
    try {
      const options = authService.getSetupOptions();
      return successResponse(res, 200, 'Setup options retrieved successfully', options);
    } catch (error) {
      console.error('Get setup options error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get public company workspace info by slug
   * GET /api/v1/auth/workspace/:slug
   */
  async getWorkspaceBySlug(req, res) {
    try {
      const { slug } = req.params;
      const workspace = await authService.getWorkspaceBySlug(slug);
      if (!workspace) {
        return errorResponse(res, 404, 'Company workspace not found');
      }
      return successResponse(res, 200, 'Workspace retrieved successfully', { workspace });
    } catch (error) {
      console.error('Get workspace by slug error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Self-service company + owner account registration
   * POST /api/v1/auth/register-business
   */
  async registerBusiness(req, res) {
    try {
      const result = await authService.registerBusiness(req.body);
      return successResponse(res, 201, 'Company workspace created successfully', result);
    } catch (error) {
      console.error('Register business error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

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
    return successResponse(res, 200, 'Logout successful');
  }

  /**
   * Set or update Manager Override PIN
   * POST /api/v1/auth/pin
   */
  async setPin(req, res) {
    try {
      const { pin } = req.body;
      await authService.setManagerPin(req.user.id, pin);
      return successResponse(res, 200, 'Manager override PIN updated successfully');
    } catch (error) {
      console.error('Set PIN error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get Manager PIN configuration status
   * GET /api/v1/auth/pin-status
   */
  async getPinStatus(req, res) {
    try {
      const status = await authService.getPinStatus(req.user.id, req.user.businessId);
      return successResponse(res, 200, 'PIN status retrieved', status);
    } catch (error) {
      console.error('Get PIN status error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Verify Manager Override PIN
   * POST /api/v1/auth/verify-pin
   */
  async verifyPin(req, res) {
    try {
      const { pin } = req.body;
      const result = await authService.verifyManagerPin(pin, req.user.businessId);
      return successResponse(res, 200, 'Manager authorization granted', result);
    } catch (error) {
      console.error('Verify PIN error:', error);
      return errorResponse(res, 401, error.message);
    }
  }

  /**
   * Request 6-digit SMS/Email OTP for password reset
   * POST /api/v1/auth/forgot-password
   */
  async forgotPassword(req, res) {
    try {
      const { identifier, phone, email } = req.body;
      const result = await authService.requestPasswordResetOtp(identifier || phone || email);
      return successResponse(res, 200, result.message, result);
    } catch (error) {
      console.error('Forgot password error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Verify OTP and set new password
   * POST /api/v1/auth/reset-password
   */
  async resetPassword(req, res) {
    try {
      const { identifier, phone, email, otp, newPassword } = req.body;
      await authService.resetPasswordWithOtp({
        identifier: identifier || phone || email,
        otp,
        newPassword,
      });
      return successResponse(res, 200, 'Password reset successfully. You can now sign in.');
    } catch (error) {
      console.error('Reset password error:', error);
      return errorResponse(res, 400, error.message);
    }
  }
}

module.exports = new AuthController();
