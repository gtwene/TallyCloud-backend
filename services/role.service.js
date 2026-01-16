const prisma = require('../config/database');

function parsePermissions(value) {
  if (!value) return [];

  // Already an array
  if (Array.isArray(value)) return value;

  // Try JSON first
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
  } catch (_) {}

  // Fallback: CSV or single value
  return String(value)
    .split(',')
    .map(p => p.trim())
    .filter(Boolean);
}


class RoleService {
  /**
   * Create a new role
   * @param {Object} roleData - Role data
   * @returns {Object} Created role
   */
  
  async createRole(roleData) {
    const { name, description, permissions } = roleData;

    // Check if role name already exists
    const existingRole = await prisma.role.findUnique({
      where: { name }
    });

    if (existingRole) {
      throw new Error('Role name already exists');
    }

    // Convert permissions array to JSON string for storage
    const permissionsJson = Array.isArray(permissions) 
      ? JSON.stringify(permissions) 
      : permissions;

    // Create role
    const role = await prisma.role.create({
      data: {
        name,
        description,
        permissions: permissionsJson,
        isSystem: false
      }
    });

    // Parse permissions back to array for response
    return {
      ...role,
      // permissions: JSON.parse(role.permissions)
      permissions: parsePermissions(role.permissions)
    };
  }

  /**
   * Get all roles with pagination
   * @param {Number} page - Page number
   * @param {Number} limit - Items per page
   * @returns {Object} Paginated roles
   */
  async getAllRoles(page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [roles, total] = await Promise.all([
      prisma.role.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { users: true }
          }
        }
      }),
      prisma.role.count()
    ]);

    // Parse permissions JSON string to array for each role
    const rolesWithParsedPermissions = roles.map(role => ({
      ...role,
      // permissions: role.permissions ? JSON.parse(role.permissions) : []
      permissions: role.permissions ? parsePermissions(role.permissions) : []
    }));

    return {
      roles: rolesWithParsedPermissions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get role by ID
   * @param {String} roleId - Role ID
   * @returns {Object} Role
   */
  async getRoleById(roleId) {
    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: {
        _count: {
          select: { users: true }
        }
      }
    });

    if (!role) {
      throw new Error('Role not found');
    }

    // Parse permissions JSON to array
    return {
      ...role,
      // permissions: role.permissions ? JSON.parse(role.permissions) : []
      permissions: role.permissions ? parsePermissions(role.permissions) : []
    };
  }

  /**
   * Update role
   * @param {String} roleId - Role ID
   * @param {Object} updateData - Data to update
   * @returns {Object} Updated role
   */
  async updateRole(roleId, updateData) {
    // Check if role exists
    const role = await prisma.role.findUnique({
      where: { id: roleId }
    });

    if (!role) {
      throw new Error('Role not found');
    }

    // Prevent updating system roles
    if (role.isSystem) {
      throw new Error('Cannot update system roles (SUPER_ADMIN, ADMIN, MANAGER, CASHIER)');
    }

    // If updating name, check for duplicates
    if (updateData.name && updateData.name !== role.name) {
      const existingRole = await prisma.role.findUnique({
        where: { name: updateData.name }
      });

      if (existingRole) {
        throw new Error('Role name already exists');
      }
    }

    // Convert permissions array to JSON string if provided
    const dataToUpdate = { ...updateData };
    if (updateData.permissions && Array.isArray(updateData.permissions)) {
      dataToUpdate.permissions = JSON.stringify(updateData.permissions);
    }

    // Update role
    const updatedRole = await prisma.role.update({
      where: { id: roleId },
      data: dataToUpdate
    });

    // Parse permissions back to array for response
    return {
      ...updatedRole,
      // permissions: updatedRole.permissions ? JSON.parse(updatedRole.permissions) : []
      permissions: updatedRole.permissions ? parsePermissions(updatedRole.permissions) : []
    };
  }

  /**
   * Delete role
   * @param {String} roleId - Role ID
   * @returns {Boolean} Success status
   */
  async deleteRole(roleId) {
    // Check if role exists
    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: {
        _count: {
          select: { users: true }
        }
      }
    });

    if (!role) {
      throw new Error('Role not found');
    }

    // Prevent deleting system roles
    if (role.isSystem) {
      throw new Error('Cannot delete system roles (SUPER_ADMIN, ADMIN, MANAGER, CASHIER)');
    }

    // Prevent deleting role with active users
    if (role._count.users > 0) {
      throw new Error(`Cannot delete role. ${role._count.users} user(s) are assigned to this role`);
    }

    // Delete role
    await prisma.role.delete({
      where: { id: roleId }
    });

    return true;
  }

  /**
   * Get all available permissions
   * @returns {Array} List of all permissions
   */
  async getAvailablePermissions() {
    // This is a static list of all possible permissions in the system
    const permissions = [
      { name: 'manage_users', description: 'Create, update, and delete users' },
      { name: 'manage_roles', description: 'Create, update, and delete roles' },
      { name: 'manage_business_config', description: 'Configure business settings' },
      { name: 'manage_categories', description: 'Create, update, and delete categories' },
      { name: 'manage_products', description: 'Create, update, and delete products' },
      { name: 'manage_tax_rules', description: 'Configure tax rules' },
      { name: 'manage_discounts', description: 'Create and manage discount rules' },
      { name: 'manage_payment_methods', description: 'Configure payment methods' },
      { name: 'manage_inventory', description: 'Manage inventory and stock' },
      { name: 'view_reports', description: 'View sales and inventory reports' },
      { name: 'manage_customers', description: 'Manage customer information' },
      { name: 'process_sales', description: 'Process sales transactions' },
      { name: 'manage_cash_drawer', description: 'Open/close cash drawer and manage cash' },
      { name: 'view_products', description: 'View product information' },
      { name: 'full_access', description: 'Full system access (SUPER_ADMIN only)' }
    ];

    return permissions;
  }
}

module.exports = new RoleService();