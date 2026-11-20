const { verifyToken } = require('../utils/jwt');
const { errorResponse } = require('../utils/response');
const { runWithTenant } = require('../utils/tenantContext');
const prisma = require('../config/database');

/**
 * Middleware to verify JWT token, authenticate user, and establish multi-tenant context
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
        firstName: true,
        lastName: true,
        isActive: true,
        businessId: true,
        locationId: true,
        roleId: true,
        role: {
          select: {
            id: true,
            name: true,
            permissions: true
          }
        },
        business: {
          select: {
            id: true,
            businessName: true,
            businessType: true,
            planTier: true,
            subscriptionStatus: true,
            isActive: true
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

    // Check if the company's subscription/account is suspended (except for SUPER_ADMIN)
    if (
      user.role.name !== 'SUPER_ADMIN' &&
      user.business &&
      (!user.business.isActive || user.business.subscriptionStatus === 'SUSPENDED')
    ) {
      return errorResponse(
        res,
        403,
        'Your company account is currently suspended. Please contact support.'
      );
    }

    // Determine active businessId for this request
    let activeBusinessId = user.businessId || decoded.businessId || null;

    // Platform owner (SUPER_ADMIN) can optionally scope to a specific company via header
    if (user.role.name === 'SUPER_ADMIN' && req.headers['x-business-id']) {
      activeBusinessId = req.headers['x-business-id'];
    }

    // Only SUPER_ADMIN may fall back to the first company if no businessId is scoped
    if (!activeBusinessId) {
      if (user.role.name === 'SUPER_ADMIN') {
        const firstBusiness = await prisma.businessConfig.findFirst({
          select: { id: true }
        });
        if (firstBusiness) {
          activeBusinessId = firstBusiness.id;
        }
      } else {
        return errorResponse(res, 403, 'Your account is not linked to an active company workspace.');
      }
    }

    user.businessId = activeBusinessId;

    // Attach user to request object
    req.user = user;

    // Run downstream route handlers inside the tenant context
    return runWithTenant(
      {
        businessId: activeBusinessId,
        userId: user.id,
        roleName: user.role.name
      },
      () => next()
    );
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

    const userPermissions = req.user.role.permissions || [];

    // SUPER_ADMIN and company ADMIN have full company operational permissions
    if (req.user.role.name === 'SUPER_ADMIN' || req.user.role.name === 'ADMIN') {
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
