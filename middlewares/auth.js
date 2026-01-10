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

    console.log('🔐 Auth Debug:');
    console.log('Authorization header:', authHeader);

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('❌ No token or invalid format');
      return errorResponse(res, 401, 'No token provided. Please login');
    }

    // Extract token
    const token = authHeader.split(' ')[1];
    console.log('Token preview:', token ? token.substring(0, 20) + '...' : 'null');

    // Verify token
    const decoded = verifyToken(token);
    console.log('✅ Token decoded:', { id: decoded.id, exp: decoded.exp });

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
      console.log('❌ User not found');
      return errorResponse(res, 401, 'User no longer exists');
    }

    if (!user.isActive) {
      console.log('❌ User inactive');
      return errorResponse(res, 401, 'Account is deactivated');
    }

    console.log('✅ Auth successful:', user.username);

    // Attach user to request object
    req.user = user;
    
    next();
  } catch (error) {
    console.error('❌ Authentication error:', error.message);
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