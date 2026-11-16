const prisma = require('../config/database');
const { getPlanDefaults } = require('../utils/planConfig');

/**
 * Helper to fetch the current company's BusinessConfig limits
 */
async function getActiveBusinessLimits(req) {
  if (!req.user || req.user.role?.name === 'SUPER_ADMIN') {
    return null; // SUPER_ADMIN is never restricted by tenant caps
  }

  const business = await prisma.businessConfig.findFirst({
    select: {
      id: true,
      businessName: true,
      planTier: true,
      subscriptionStatus: true,
      maxProducts: true,
      maxUsers: true,
      maxLocations: true,
      maxMonthlySales: true
    }
  });

  return business;
}

/**
 * Enforce maxProducts cap when creating a new product
 */
const checkProductLimit = async (req, res, next) => {
  try {
    const business = await getActiveBusinessLimits(req);
    if (!business) return next();

    const maxProducts = business.maxProducts || getPlanDefaults(business.planTier).maxProducts;
    const currentProducts = await prisma.product.count();

    if (currentProducts >= maxProducts) {
      return res.status(403).json({
        success: false,
        code: 'PLAN_LIMIT_REACHED',
        resource: 'products',
        planTier: business.planTier,
        current: currentProducts,
        limit: maxProducts,
        message: `You have reached the ${business.planTier} plan limit of ${maxProducts} products (${currentProducts}/${maxProducts} used). Please upgrade your plan to add more products.`
      });
    }

    next();
  } catch (error) {
    console.error('Check product limit error:', error);
    next();
  }
};

/**
 * Enforce maxUsers cap when creating a new staff account
 */
const checkUserLimit = async (req, res, next) => {
  try {
    const business = await getActiveBusinessLimits(req);
    if (!business) return next();

    const maxUsers = business.maxUsers || getPlanDefaults(business.planTier).maxUsers;
    const currentUsers = await prisma.user.count();

    if (currentUsers >= maxUsers) {
      return res.status(403).json({
        success: false,
        code: 'PLAN_LIMIT_REACHED',
        resource: 'users',
        planTier: business.planTier,
        current: currentUsers,
        limit: maxUsers,
        message: `You have reached the ${business.planTier} plan limit of ${maxUsers} staff accounts (${currentUsers}/${maxUsers} used). Please upgrade your plan to add more staff.`
      });
    }

    next();
  } catch (error) {
    console.error('Check user limit error:', error);
    next();
  }
};

/**
 * Enforce maxLocations cap when creating a new store/warehouse branch
 */
const checkLocationLimit = async (req, res, next) => {
  try {
    const business = await getActiveBusinessLimits(req);
    if (!business) return next();

    const maxLocations = business.maxLocations || getPlanDefaults(business.planTier).maxLocations;
    const currentLocations = await prisma.location.count();

    if (currentLocations >= maxLocations) {
      return res.status(403).json({
        success: false,
        code: 'PLAN_LIMIT_REACHED',
        resource: 'locations',
        planTier: business.planTier,
        current: currentLocations,
        limit: maxLocations,
        message: `You have reached the ${business.planTier} plan limit of ${maxLocations} store location(s) (${currentLocations}/${maxLocations} used). Upgrade to Growth or Pro to manage multiple branches.`
      });
    }

    next();
  } catch (error) {
    console.error('Check location limit error:', error);
    next();
  }
};

/**
 * Enforce maxMonthlySales cap when processing a sale
 */
const checkMonthlySaleLimit = async (req, res, next) => {
  try {
    const business = await getActiveBusinessLimits(req);
    if (!business) return next();

    const maxMonthlySales =
      business.maxMonthlySales || getPlanDefaults(business.planTier).maxMonthlySales;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);

    const monthlySalesCount = await prisma.sale.count({
      where: {
        createdAt: { gte: startOfMonth }
      }
    });

    if (monthlySalesCount >= maxMonthlySales) {
      return res.status(403).json({
        success: false,
        code: 'PLAN_LIMIT_REACHED',
        resource: 'monthlySales',
        planTier: business.planTier,
        current: monthlySalesCount,
        limit: maxMonthlySales,
        message: `You have reached your ${business.planTier} plan monthly cap of ${maxMonthlySales} sales transactions for this month. Please upgrade your plan for higher or unlimited monthly sales.`
      });
    }

    next();
  } catch (error) {
    console.error('Check monthly sale limit error:', error);
    next();
  }
};

/**
 * Enforce feature availability by plan tier (e.g. 'aiAssistant', 'invoiceExtraction', 'stockTransfers')
 */
const checkPlanFeature = (featureKey, featureLabel) => {
  return async (req, res, next) => {
    try {
      const business = await getActiveBusinessLimits(req);
      if (!business) return next();

      const planDef = getPlanDefaults(business.planTier);
      const isAllowed = planDef.features?.[featureKey] !== false;

      if (!isAllowed) {
        return res.status(403).json({
          success: false,
          code: 'PLAN_FEATURE_LOCKED',
          feature: featureKey,
          planTier: business.planTier,
          message: `${featureLabel || featureKey} is not included in the ${planDef.name} (${business.planTier}) plan. Upgrade to Growth or Business Pro to unlock this feature.`
        });
      }

      next();
    } catch (error) {
      console.error('Check plan feature error:', error);
      next();
    }
  };
};

module.exports = {
  checkProductLimit,
  checkUserLimit,
  checkLocationLimit,
  checkMonthlySaleLimit,
  checkPlanFeature
};
