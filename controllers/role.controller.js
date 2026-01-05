const roleService = require('../services/role.service');
const { successResponse, errorResponse } = require('../utils/response');

class RoleController {
  /**
   * Create new role
   * POST /api/v1/roles
   */
  async createRole(req, res) {
    try {
      const role = await roleService.createRole(req.body);
      
      return successResponse(res, 201, 'Role created successfully', { role });
    } catch (error) {
      console.error('Create role error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get all roles
   * GET /api/v1/roles
   */
  async getAllRoles(req, res) {
    try {
      const { page = 1, limit = 10 } = req.query;
      const result = await roleService.getAllRoles(parseInt(page), parseInt(limit));
      
      // If user is ADMIN, filter out SUPER_ADMIN role
      let filteredRoles = result.roles;
      let filteredTotal = result.pagination.total;

      if (req.user.role.name === 'ADMIN') {
        filteredRoles = result.roles.filter(role => role.name !== 'SUPER_ADMIN');
        filteredTotal = filteredRoles.length;
      }

      return successResponse(res, 200, 'Roles retrieved successfully', {
        roles: filteredRoles,
        pagination: {
          ...result.pagination,
          total: filteredTotal,
          pages: Math.ceil(filteredTotal / result.pagination.limit)
        }
      });
    } catch (error) {
      console.error('Get roles error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get role by ID
   * GET /api/v1/roles/:id
   */
  async getRoleById(req, res) {
    try {
      const role = await roleService.getRoleById(req.params.id);
      
      return successResponse(res, 200, 'Role retrieved successfully', { role });
    } catch (error) {
      console.error('Get role error:', error);
      return errorResponse(res, 404, error.message);
    }
  }

  /**
   * Update role
   * PUT /api/v1/roles/:id
   */
  async updateRole(req, res) {
    try {
      const role = await roleService.updateRole(req.params.id, req.body);
      
      return successResponse(res, 200, 'Role updated successfully', { role });
    } catch (error) {
      console.error('Update role error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Delete role
   * DELETE /api/v1/roles/:id
   */
  async deleteRole(req, res) {
    try {
      await roleService.deleteRole(req.params.id);
      
      return successResponse(res, 200, 'Role deleted successfully');
    } catch (error) {
      console.error('Delete role error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get available permissions
   * GET /api/v1/roles/permissions/available
   */
  async getAvailablePermissions(req, res) {
    try {
      const permissions = await roleService.getAvailablePermissions();
      
      return successResponse(res, 200, 'Permissions retrieved successfully', { permissions });
    } catch (error) {
      console.error('Get permissions error:', error);
      return errorResponse(res, 500, error.message);
    }
  }
}

module.exports = new RoleController();