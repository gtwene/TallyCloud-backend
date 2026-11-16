const prisma = require('../config/database');
const { hashPassword } = require('../utils/password');
const { getTenantContext } = require('../utils/tenantContext');

class UserService {
  /**
   * Create a new user
   * @param {Object} userData - User data
   * @returns {Object} Created user
   */
  async createUser(userData) {
    const { email, username, password, firstName, lastName, phone, roleId, isActive = true } = userData;

    // Check if email already exists
    const existingEmail = await prisma.user.findUnique({
      where: { email }
    });

    if (existingEmail) {
      throw new Error('Email already exists');
    }

    // Check if username already exists
    const existingUsername = await prisma.user.findUnique({
      where: { username }
    });

    if (existingUsername) {
      throw new Error('Username already exists');
    }

    // Verify role exists
    const role = await prisma.role.findUnique({
      where: { id: roleId }
    });

    if (!role) {
      throw new Error('Invalid role ID');
    }

    const ctx = getTenantContext();
    if (role.name === 'SUPER_ADMIN' && ctx?.roleName !== 'SUPER_ADMIN') {
      throw new Error('Only a platform Super Admin can assign the SUPER_ADMIN role');
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        username,
        password: hashedPassword,
        firstName,
        lastName,
        phone,
        roleId,
        isActive
      },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        phone: true,
        isActive: true,
        role: {
          select: {
            id: true,
            name: true,
            description: true
          }
        },
        createdAt: true,
        updatedAt: true
      }
    });

    return user;
  }

  /**
   * Get all users with pagination and filters
   * @param {Object} filters - Filter options
   * @returns {Object} Paginated users
   */
  async getAllUsers(filters = {}) {
    const {
      page = 1,
      limit = 10,
      search = '',
      roleId = null,
      isActive = null
    } = filters;

    // Convert to integers
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    // Build where clause
    const where = {};
    const ctx = getTenantContext();
    if (ctx?.roleName !== 'SUPER_ADMIN') {
      where.role = {
        name: { not: 'SUPER_ADMIN' }
      };
    }

    // Search filter (email, username, firstName, lastName)
    if (search) {
      where.OR = [
        { email: { contains: search } },
        { username: { contains: search } },
        { firstName: { contains: search } },
        { lastName: { contains: search } }
      ];
    }

    // Role filter
    if (roleId) {
      where.roleId = roleId;
    }

    // Active status filter
    if (isActive !== null) {
      where.isActive = isActive === 'true' || isActive === true;
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          phone: true,
          isActive: true,
          role: {
            select: {
              id: true,
              name: true,
              description: true
            }
          },
          createdAt: true,
          updatedAt: true
        }
      }),
      prisma.user.count({ where })
    ]);

    return {
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    };
  }

  /**
   * Get user by ID
   * @param {String} userId - User ID
   * @returns {Object} User
   */
  async getUserById(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        phone: true,
        isActive: true,
        role: {
          select: {
            id: true,
            name: true,
            description: true,
            permissions: true
          }
        },
        createdAt: true,
        updatedAt: true
      }
    });

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  }

  /**
   * Update user
   * @param {String} userId - User ID
   * @param {Object} updateData - Data to update
   * @returns {Object} Updated user
   */
  async updateUser(userId, updateData) {
    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new Error('User not found');
    }

    // If updating email, check for duplicates
    if (updateData.email && updateData.email !== user.email) {
      const existingEmail = await prisma.user.findUnique({
        where: { email: updateData.email }
      });

      if (existingEmail) {
        throw new Error('Email already exists');
      }
    }

    // If updating username, check for duplicates
    if (updateData.username && updateData.username !== user.username) {
      const existingUsername = await prisma.user.findUnique({
        where: { username: updateData.username }
      });

      if (existingUsername) {
        throw new Error('Username already exists');
      }
    }

    // If updating role, verify it exists
    if (updateData.roleId) {
      const role = await prisma.role.findUnique({
        where: { id: updateData.roleId }
      });

      if (!role) {
        throw new Error('Invalid role ID');
      }

      const ctx = getTenantContext();
      if (role.name === 'SUPER_ADMIN' && ctx?.roleName !== 'SUPER_ADMIN') {
        throw new Error('Only a platform Super Admin can assign the SUPER_ADMIN role');
      }
    }

    // Remove password from update data (use separate change password endpoint)
    delete updateData.password;

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        phone: true,
        isActive: true,
        role: {
          select: {
            id: true,
            name: true,
            description: true
          }
        },
        createdAt: true,
        updatedAt: true
      }
    });

    return updatedUser;
  }

  /**
   * Delete user
   * @param {String} userId - User ID
   * @returns {Boolean} Success status
   */
  async deleteUser(userId) {
    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: true
      }
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Prevent deleting SUPER_ADMIN users
    if (user.role.name === 'SUPER_ADMIN') {
      // Check if there's only one SUPER_ADMIN
      const superAdminCount = await prisma.user.count({
        where: {
          role: {
            name: 'SUPER_ADMIN'
          }
        }
      });

      if (superAdminCount <= 1) {
        throw new Error('Cannot delete the last SUPER_ADMIN user');
      }
    }

    // Delete user
    await prisma.user.delete({
      where: { id: userId }
    });

    return true;
  }

  /**
   * Toggle user active status
   * @param {String} userId - User ID
   * @returns {Object} Updated user
   */
  async toggleUserStatus(userId) {
    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: true
      }
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Prevent deactivating the last SUPER_ADMIN
    if (user.role.name === 'SUPER_ADMIN' && user.isActive) {
      const activeSuperAdminCount = await prisma.user.count({
        where: {
          role: {
            name: 'SUPER_ADMIN'
          },
          isActive: true
        }
      });

      if (activeSuperAdminCount <= 1) {
        throw new Error('Cannot deactivate the last active SUPER_ADMIN user');
      }
    }

    // Toggle status
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { isActive: !user.isActive },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        phone: true,
        isActive: true,
        role: {
          select: {
            id: true,
            name: true,
            description: true
          }
        },
        createdAt: true,
        updatedAt: true
      }
    });

    return updatedUser;
  }

  /**
   * Change user password
   * @param {String} userId - User ID
   * @param {String} currentPassword - Current password
   * @param {String} newPassword - New password
   * @returns {Object} Success message
   */
  async changePassword(userId, currentPassword, newPassword) {
    const bcrypt = require('bcryptjs');
    
    // Get user with password
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, password: true }
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.password);
    if (!isValidPassword) {
      throw new Error('Current password is incorrect');
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword }
    });

    return { message: 'Password changed successfully' };
  }
}

module.exports = new UserService();