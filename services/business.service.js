const prisma = require('../config/database');
const { runWithTenant } = require('../utils/tenantContext');
const { PLAN_TIERS, getPlanDefaults } = require('../utils/planConfig');
const planTierService = require('./planTier.service');

const slugifyCompany = (name) => {
  if (!name) return 'workspace';
  const slug = String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'workspace';
};

class BusinessService {
  slugify(name) {
    return slugifyCompany(name);
  }
  /**
   * Get business configuration for the active tenant
   * @returns {Object} Business configuration with usage counts and monthly sales count
   */
  async getBusinessConfig() {
    let businessConfig = await prisma.businessConfig.findFirst({
      include: {
        _count: {
          select: {
            products: true,
            users: true,
            locations: true,
            sales: true
          }
        }
      }
    });

    // If no config exists (e.g. fresh DB), create a default one
    if (!businessConfig) {
      businessConfig = await prisma.businessConfig.create({
        data: {
          businessName: 'My Business',
          businessType: 'RETAIL',
          currency: 'GHS',
          timezone: 'Africa/Accra',
          country: 'Ghana',
          dateFormat: 'DD/MM/YYYY',
          timeFormat: '12h',
          planTier: 'FREE',
          subscriptionStatus: 'ACTIVE',
          maxProducts: 30,
          maxUsers: 2,
          maxLocations: 1,
          maxMonthlySales: 150,
          isActive: true
        },
        include: {
          _count: {
            select: {
              products: true,
              users: true,
              locations: true,
              sales: true
            }
          }
        }
      });
    }

    // Count this calendar month's sales for this business
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const monthlySalesCount = await prisma.sale.count({
      where: {
        createdAt: { gte: startOfMonth }
      }
    });

    const planDef = getPlanDefaults(businessConfig.planTier);

    return {
      ...businessConfig,
      slug: slugifyCompany(businessConfig.businessName),
      monthlySalesCount,
      planFeatures: planDef.features,
      planDetails: planDef
    };
  }

  /**
   * Public Lookup: Find a company workspace by its URL slug or ID
   * @param {String} slug
   */
  async getPublicWorkspaceBySlug(slug) {
    if (!slug) return null;
    const normalizedSlug = slugifyCompany(slug);

    return runWithTenant({ bypassTenant: true }, async () => {
      const businesses = await prisma.businessConfig.findMany({
        where: { isActive: true },
        select: {
          id: true,
          businessName: true,
          businessType: true,
          logo: true,
          city: true,
          country: true,
          currency: true,
          planTier: true
        },
        orderBy: { createdAt: 'asc' }
      });

      const matched = businesses.find(
        (b) =>
          b.id === slug ||
          slugifyCompany(b.businessName) === normalizedSlug
      );

      if (!matched) return null;

      return {
        ...matched,
        slug: slugifyCompany(matched.businessName)
      };
    });
  }

  /**
   * Get detailed subscription usage & available plans catalog for the active company
   */
  async getSubscriptionUsage() {
    const business = await this.getBusinessConfig();
    const liveTier = await planTierService.getTierByCode(business.planTier);
    const planDef = liveTier || getPlanDefaults(business.planTier);

    const maxProducts = business.maxProducts ?? planDef.maxProducts;
    const maxUsers = business.maxUsers ?? planDef.maxUsers;
    const maxLocations = business.maxLocations ?? planDef.maxLocations;
    const maxMonthlySales = business.maxMonthlySales ?? planDef.maxMonthlySales;

    const usedProducts = business._count?.products || 0;
    const usedUsers = business._count?.users || 0;
    const usedLocations = business._count?.locations || 0;
    const usedMonthlySales = business.monthlySalesCount || 0;

    return {
      businessId: business.id,
      businessName: business.businessName,
      planTier: business.planTier,
      subscriptionStatus: business.subscriptionStatus,
      currentPlan: planDef,
      features: planDef.features,
      usage: {
        products: {
          used: usedProducts,
          limit: maxProducts,
          percentage: Math.min(100, Math.round((usedProducts / maxProducts) * 100)),
          isReached: usedProducts >= maxProducts
        },
        users: {
          used: usedUsers,
          limit: maxUsers,
          percentage: Math.min(100, Math.round((usedUsers / maxUsers) * 100)),
          isReached: usedUsers >= maxUsers
        },
        locations: {
          used: usedLocations,
          limit: maxLocations,
          percentage: Math.min(100, Math.round((usedLocations / maxLocations) * 100)),
          isReached: usedLocations >= maxLocations
        },
        monthlySales: {
          used: usedMonthlySales,
          limit: maxMonthlySales,
          percentage: Math.min(100, Math.round((usedMonthlySales / maxMonthlySales) * 100)),
          isReached: usedMonthlySales >= maxMonthlySales
        }
      },
      availablePlans: await planTierService.getAllTiers()
    };
  }

  /**
   * Update business configuration for the active tenant
   * @param {Object} updateData - Data to update
   * @returns {Object} Updated business configuration
   */
  async updateBusinessConfig(updateData) {
    let businessConfig = await this.getBusinessConfig();

    businessConfig = await prisma.businessConfig.update({
      where: { id: businessConfig.id },
      data: updateData
    });

    return businessConfig;
  }

  /**
   * Platform Owner (SUPER_ADMIN): Get all registered companies and their usage stats
   */
  async getAllBusinesses() {
    return runWithTenant({ bypassTenant: true }, async () => {
      const businesses = await prisma.businessConfig.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          users: {
            where: {
              role: { name: 'ADMIN' }
            },
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              username: true,
              phone: true
            },
            take: 1
          },
          _count: {
            select: {
              users: true,
              products: true,
              locations: true,
              sales: true
            }
          }
        }
      });

      return {
        businesses,
        availablePlans: await planTierService.getAllTiers()
      };
    });
  }

  /**
   * Platform Owner (SUPER_ADMIN): Update a company's plan tier, limits, or active status
   */
  async updateBusinessPlan(businessId, planData) {
    return runWithTenant({ bypassTenant: true }, async () => {
      const {
        planTier,
        subscriptionStatus,
        maxProducts,
        maxUsers,
        maxLocations,
        maxMonthlySales,
        isActive,
        applyTierDefaults
      } = planData;

      const tierDefaults = planTier
        ? (await planTierService.getTierByCode(planTier)) || getPlanDefaults(planTier)
        : null;

      const dataToUpdate = {};
      if (planTier !== undefined) dataToUpdate.planTier = planTier;
      if (subscriptionStatus !== undefined) dataToUpdate.subscriptionStatus = subscriptionStatus;
      if (isActive !== undefined) dataToUpdate.isActive = Boolean(isActive);

      if (applyTierDefaults && tierDefaults) {
        dataToUpdate.maxProducts = tierDefaults.maxProducts;
        dataToUpdate.maxUsers = tierDefaults.maxUsers;
        dataToUpdate.maxLocations = tierDefaults.maxLocations;
        dataToUpdate.maxMonthlySales = tierDefaults.maxMonthlySales;
      } else {
        if (maxProducts !== undefined) dataToUpdate.maxProducts = Number(maxProducts);
        if (maxUsers !== undefined) dataToUpdate.maxUsers = Number(maxUsers);
        if (maxLocations !== undefined) dataToUpdate.maxLocations = Number(maxLocations);
        if (maxMonthlySales !== undefined) dataToUpdate.maxMonthlySales = Number(maxMonthlySales);
      }

      return prisma.businessConfig.update({
        where: { id: businessId },
        data: dataToUpdate,
        include: {
          users: {
            where: {
              role: { name: 'ADMIN' }
            },
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              username: true,
              phone: true
            },
            take: 1
          },
          _count: {
            select: {
              users: true,
              products: true,
              locations: true,
              sales: true
            }
          }
        }
      });
    });
  }

  /**
   * Get business types
   * @returns {Array} Available business types
   */
  getBusinessTypes() {
    return [
      { value: 'COFFEE_SHOP', label: 'Coffee Shop', icon: 'local_cafe' },
      { value: 'BOBA_TEA', label: 'Beverage & Tea', icon: 'local_drink' },
      { value: 'SUPERMARKET', label: 'Supermarket', icon: 'storefront' },
      { value: 'PHARMACY', label: 'Pharmacy', icon: 'local_pharmacy' },
      { value: 'RESTAURANT', label: 'Restaurant', icon: 'restaurant' },
      { value: 'RETAIL', label: 'Retail Store', icon: 'shopping_bag' },
      { value: 'GROCERY', label: 'Grocery Store', icon: 'shopping_cart' },
      { value: 'BAKERY', label: 'Bakery', icon: 'bakery_dining' },
      { value: 'OTHER', label: 'General Business', icon: 'business' }
    ];
  }

  /**
   * Get supported currencies
   * @returns {Array} Available currencies
   */
  getSupportedCurrencies() {
    return [
      { code: 'GHS', name: 'Ghanaian Cedi', symbol: '₵' },
      { code: 'USD', name: 'US Dollar', symbol: '$' },
      { code: 'EUR', name: 'Euro', symbol: '€' },
      { code: 'GBP', name: 'British Pound', symbol: '£' },
      { code: 'NGN', name: 'Nigerian Naira', symbol: '₦' },
      { code: 'ZAR', name: 'South African Rand', symbol: 'R' }
    ];
  }

  /**
   * Get supported timezones
   * @returns {Array} Available timezones
   */
  getSupportedTimezones() {
    return [
      { value: 'Africa/Accra', label: 'Africa/Accra (GMT)' },
      { value: 'Africa/Lagos', label: 'Africa/Lagos (WAT)' },
      { value: 'Africa/Johannesburg', label: 'Africa/Johannesburg (SAST)' },
      { value: 'Africa/Cairo', label: 'Africa/Cairo (EET)' },
      { value: 'Africa/Nairobi', label: 'Africa/Nairobi (EAT)' },
      { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
      { value: 'America/New_York', label: 'America/New York (EST/EDT)' },
      { value: 'America/Los_Angeles', label: 'America/Los Angeles (PST/PDT)' },
      { value: 'Asia/Dubai', label: 'Asia/Dubai (GST)' }
    ];
  }

  /**
   * Get date formats
   * @returns {Array} Available date formats
   */
  getDateFormats() {
    return [
      { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (31/12/2024)' },
      { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY (12/31/2024)' },
      { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (2024-12-31)' }
    ];
  }

  /**
   * Get time formats
   * @returns {Array} Available time formats
   */
  getTimeFormats() {
    return [
      { value: '12h', label: '12-hour (02:30 PM)' },
      { value: '24h', label: '24-hour (14:30)' }
    ];
  }

  /**
   * Reset business configuration to defaults
   * @returns {Object} Reset business configuration
   */
  async resetBusinessConfig() {
    const businessConfig = await this.getBusinessConfig();

    const resetData = {
      businessName: 'My Business',
      businessType: 'RETAIL',
      email: null,
      phone: null,
      address: null,
      city: null,
      state: null,
      country: 'Ghana',
      taxNumber: null,
      logo: null,
      currency: 'GHS',
      timezone: 'Africa/Accra',
      dateFormat: 'DD/MM/YYYY',
      timeFormat: '12h',
      allowNegativeInventory: false,
      lowStockAlert: true,
      lowStockThreshold: 10,
      enableLoyaltyProgram: false,
      enableTipping: false,
      isActive: true
    };

    const updatedConfig = await prisma.businessConfig.update({
      where: { id: businessConfig.id },
      data: resetData
    });

    return updatedConfig;
  }
}

module.exports = new BusinessService();
