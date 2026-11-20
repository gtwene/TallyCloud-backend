const prisma = require('../config/database');
const { runWithTenant } = require('../utils/tenantContext');
const { PLAN_TIERS } = require('../utils/planConfig');

class PlanTierService {
  /**
   * Seed default tiers if platform_plan_tiers is empty or requested
   */
  async ensureSeededTiers(force = false) {
    return runWithTenant({ bypassTenant: true }, async () => {
      try {
        const count = await prisma.platformPlanTier.count();
        if (count > 0 && !force) return;

        console.log('Seeding initial platform plan tiers into database...');
        const seedEntries = Object.values(PLAN_TIERS).map((p) => ({
          code: p.code,
          name: p.name,
          description: p.description,
          price: p.price,
          currency: p.currency || 'GHS',
          billingPeriod: p.billingPeriod || 'month',
          maxProducts: p.maxProducts,
          maxUsers: p.maxUsers,
          maxLocations: p.maxLocations,
          maxMonthlySales: p.maxMonthlySales,
          features: p.features || {},
          highlights: p.highlights || [],
          isDiscountActive: false,
          isActive: true,
        }));

        for (const entry of seedEntries) {
          await prisma.platformPlanTier.upsert({
            where: { code: entry.code },
            update: force ? entry : {},
            create: entry,
          });
        }
      } catch (err) {
        console.error('Error in ensureSeededTiers:', err);
      }
    });
  }

  buildDynamicHighlights(tier) {
    const maxP = Number(tier.maxProducts || 0);
    const maxU = Number(tier.maxUsers || 0);
    const maxL = Number(tier.maxLocations || 0);
    const maxS = Number(tier.maxMonthlySales || 0);

    const capacityLines = [
      maxP >= 999999 ? 'Unlimited products & SKUs' : `Up to ${maxP.toLocaleString()} products`,
      maxU >= 999999 ? 'Unlimited staff accounts & roles' : `Up to ${maxU.toLocaleString()} staff accounts`,
      maxL >= 999999
        ? 'Unlimited store locations & warehouses'
        : maxL === 1
        ? '1 store location'
        : `Up to ${maxL.toLocaleString()} store locations`,
      maxS >= 999999 ? 'Unlimited monthly sales transactions' : `Up to ${maxS.toLocaleString()} sales transactions / month`,
    ];

    const rawHighlights = Array.isArray(tier.highlights) ? tier.highlights : [];
    const extraHighlights = rawHighlights.filter(
      (line) => !/^\s*(Up to |Unlimited |1 store )/i.test(String(line))
    );

    return [...capacityLines, ...extraHighlights];
  }

  /**
   * Format tier for API output with dynamic discount calculations
   */
  formatTier(tier) {
    const rawPrice = Number(tier.price);
    const rawDiscountPrice = tier.discountPrice !== null ? Number(tier.discountPrice) : null;
    const isDiscountActive = Boolean(tier.isDiscountActive && rawDiscountPrice !== null && rawDiscountPrice < rawPrice);

    const effectivePrice = isDiscountActive ? rawDiscountPrice : rawPrice;
    const savingsAmount = isDiscountActive ? rawPrice - rawDiscountPrice : 0;
    const calculatedPercent =
      isDiscountActive && rawPrice > 0
        ? tier.discountPercent || Math.round((savingsAmount / rawPrice) * 100)
        : null;

    return {
      id: tier.id,
      code: tier.code,
      name: tier.name,
      description: tier.description,
      price: rawPrice,
      effectivePrice,
      currency: tier.currency || 'GHS',
      billingPeriod: tier.billingPeriod || 'month',
      isDiscountActive: Boolean(tier.isDiscountActive),
      hasDiscount: isDiscountActive,
      discountPrice: rawDiscountPrice,
      discountPercent: calculatedPercent,
      discountLabel: tier.discountLabel || (isDiscountActive ? `${calculatedPercent}% OFF` : null),
      savingsAmount,
      maxProducts: tier.maxProducts,
      maxUsers: tier.maxUsers,
      maxLocations: tier.maxLocations,
      maxMonthlySales: tier.maxMonthlySales,
      features: tier.features || {},
      highlights: this.buildDynamicHighlights(tier),
      isActive: tier.isActive,
    };
  }

  /**
   * Get all available plan tiers with real-time prices & discounts
   */
  async getAllTiers() {
    try {
      await this.ensureSeededTiers();

      const tiers = await runWithTenant({ bypassTenant: true }, async () => {
        return prisma.platformPlanTier.findMany({
          where: { isActive: true },
          orderBy: { price: 'asc' },
        });
      });

      if (tiers && tiers.length > 0) {
        return tiers.map((t) => this.formatTier(t));
      }
    } catch (err) {
      console.error('Error fetching tiers from DB, using fallback config:', err);
    }

    // Always fallback to static PLAN_TIERS so cards NEVER disappear
    return Object.values(PLAN_TIERS).map((p) => ({
      ...p,
      effectivePrice: p.price,
      hasDiscount: false,
      isDiscountActive: false,
    }));
  }

  /**
   * Super Admin: Force re-seed default tiers
   */
  async seedTiers() {
    await this.ensureSeededTiers(true);
    return this.getAllTiers();
  }

  /**
   * Get single tier by code (e.g. STARTER, PRO)
   */
  async getTierByCode(code) {
    await this.ensureSeededTiers();

    return runWithTenant({ bypassTenant: true }, async () => {
      const tier = await prisma.platformPlanTier.findUnique({
        where: { code: code.toUpperCase() },
      });

      if (!tier) {
        // Fallback to static plan config
        const fallback = PLAN_TIERS[code.toUpperCase()];
        if (!fallback) throw new Error(`Plan tier not found: ${code}`);
        return fallback;
      }

      return this.formatTier(tier);
    });
  }

  /**
   * Super Admin: Update subscription price, discount, quotas, or status
   */
  async updateTier(code, updateData) {
    await this.ensureSeededTiers();

    return runWithTenant({ bypassTenant: true }, async () => {
      const {
        price,
        discountPrice,
        discountPercent,
        discountLabel,
        isDiscountActive,
        name,
        description,
        maxProducts,
        maxUsers,
        maxLocations,
        maxMonthlySales,
        isActive,
      } = updateData;

      const dataToUpdate = {};

      if (price !== undefined) dataToUpdate.price = Number(price);
      if (discountPrice !== undefined) {
        dataToUpdate.discountPrice = discountPrice === null || discountPrice === '' ? null : Number(discountPrice);
      }
      if (discountPercent !== undefined) {
        dataToUpdate.discountPercent = discountPercent === null || discountPercent === '' ? null : Number(discountPercent);
      }
      if (discountLabel !== undefined) dataToUpdate.discountLabel = discountLabel;
      if (isDiscountActive !== undefined) dataToUpdate.isDiscountActive = Boolean(isDiscountActive);

      if (name !== undefined) dataToUpdate.name = name;
      if (description !== undefined) dataToUpdate.description = description;

      if (maxProducts !== undefined) dataToUpdate.maxProducts = Number(maxProducts);
      if (maxUsers !== undefined) dataToUpdate.maxUsers = Number(maxUsers);
      if (maxLocations !== undefined) dataToUpdate.maxLocations = Number(maxLocations);
      if (maxMonthlySales !== undefined) dataToUpdate.maxMonthlySales = Number(maxMonthlySales);
      if (isActive !== undefined) dataToUpdate.isActive = Boolean(isActive);

      const updated = await prisma.platformPlanTier.update({
        where: { code: code.toUpperCase() },
        data: dataToUpdate,
      });

      // Sync updated quota limits to all existing businesses on this plan tier
      const businessQuotaUpdates = {};
      if (maxProducts !== undefined) businessQuotaUpdates.maxProducts = Number(maxProducts);
      if (maxUsers !== undefined) businessQuotaUpdates.maxUsers = Number(maxUsers);
      if (maxLocations !== undefined) businessQuotaUpdates.maxLocations = Number(maxLocations);
      if (maxMonthlySales !== undefined) businessQuotaUpdates.maxMonthlySales = Number(maxMonthlySales);

      if (Object.keys(businessQuotaUpdates).length > 0) {
        await prisma.businessConfig.updateMany({
          where: { planTier: code.toUpperCase() },
          data: businessQuotaUpdates,
        });
      }

      return this.formatTier(updated);
    });
  }
}

module.exports = new PlanTierService();
