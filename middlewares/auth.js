const { verifyToken } = require('../utils/jwt');
const { errorResponse } = require('../utils/response');
const prisma = require('../config/database');

/**
 * Middleware to verify JWT token and authenticate user
 */
const authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 401, 'No token provided. Please login');
    }

    // Extract token
    const token = authHeader.split(' ')[1];

    // Verify token
    const decoded = verifyToken(token);

    // Check if user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        username: true,
        isActive: true,
        roleId: true,
        role: {
          select: {
            id: true,
            name: true,
            permissions: true
          }
        }
      }
    });

    if (!user) {
      return errorResponse(res, 401, 'User no longer exists');
    }

    if (!user.isActive) {
      return errorResponse(res, 401, 'Account is deactivated');
    }

    // Attach user to request object
    req.user = user;
    
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return errorResponse(res, 401, 'Invalid or expired token');
  }
};

/**
 * Middleware to check if user has required role
 * @param {Array} allowedRoles - Array of allowed role names
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 401, 'User not authenticated');
    }

    const userRole = req.user.role.name;

    if (!allowedRoles.includes(userRole)) {
      return errorResponse(
        res, 
        403, 
        `Access denied. Required roles: ${allowedRoles.join(', ')}`
      );
    }

    next();
  };
};

/**
 * Middleware to check if user has specific permission
 * @param {String} permission - Required permission
 */
const checkPermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 401, 'User not authenticated');
    }

    const userPermissions = req.user.role.permissions;

    // SUPER_ADMIN has all permissions
    if (req.user.role.name === 'SUPER_ADMIN') {
      return next();
    }

    // Check if user has the required permission
    if (!userPermissions.includes(permission)) {
      return errorResponse(
        res, 
        403, 
        `Access denied. Required permission: ${permission}`
      );
    }

    next();
  };
};

module.exports = {
  authenticate,
  authorize,
  checkPermission
};