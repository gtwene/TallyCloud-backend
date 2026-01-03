const prisma = require('../config/database');

class TaxService {
  /**
   * Create a new tax rule
   * @param {Object} taxData - Tax rule data
   * @returns {Object} Created tax rule
   */
  async createTaxRule(taxData) {
    const { name, description, taxType, rate, isActive = true, applyToAll = false } = taxData;

    // Check if tax rule name already exists
    const existingTaxRule = await prisma.taxRule.findUnique({
      where: { name }
    });

    if (existingTaxRule) {
      throw new Error('Tax rule name already exists');
    }

    // Create tax rule
    const taxRule = await prisma.taxRule.create({
      data: {
        name,
        description,
        taxType,
        rate,
        isActive,
        applyToAll
      }
    });

    // If applyToAll is true, assign to all existing products
    if (applyToAll) {
      const allProducts = await prisma.product.findMany({
        where: { taxable: true },
        select: { id: true }
      });

      if (allProducts.length > 0) {
        await prisma.productTaxRule.createMany({
          data: allProducts.map(product => ({
            productId: product.id,
            taxRuleId: taxRule.id
          })),
          skipDuplicates: true
        });
      }
    }

    return taxRule;
  }

  /**
   * Get all tax rules
   * @param {Boolean} includeInactive - Include inactive tax rules
   * @returns {Array} Tax rules
   */
  async getAllTaxRules(includeInactive = false) {
    const where = {};

    if (!includeInactive) {
      where.isActive = true;
    }

    const taxRules = await prisma.taxRule.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            productTaxRules: true
          }
        }
      }
    });

    return taxRules;
  }

  /**
   * Get tax rule by ID
   * @param {String} taxRuleId - Tax rule ID
   * @returns {Object} Tax rule
   */
  async getTaxRuleById(taxRuleId) {
    const taxRule = await prisma.taxRule.findUnique({
      where: { id: taxRuleId },
      include: {
        productTaxRules: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
                sellingPrice: true
              }
            }
          }
        },
        _count: {
          select: {
            productTaxRules: true
          }
        }
      }
    });

    if (!taxRule) {
      throw new Error('Tax rule not found');
    }

    return taxRule;
  }

  /**
   * Update tax rule
   * @param {String} taxRuleId - Tax rule ID
   * @param {Object} updateData - Data to update
   * @returns {Object} Updated tax rule
   */
  async updateTaxRule(taxRuleId, updateData) {
    // Check if tax rule exists
    const taxRule = await prisma.taxRule.findUnique({
      where: { id: taxRuleId }
    });

    if (!taxRule) {
      throw new Error('Tax rule not found');
    }

    // If updating name, check for duplicates
    if (updateData.name && updateData.name !== taxRule.name) {
      const existingTaxRule = await prisma.taxRule.findUnique({
        where: { name: updateData.name }
      });

      if (existingTaxRule) {
        throw new Error('Tax rule name already exists');
      }
    }

    // If changing applyToAll from false to true
    if (updateData.applyToAll === true && !taxRule.applyToAll) {
      // Get all taxable products not already assigned to this tax
      const allProducts = await prisma.product.findMany({
        where: {
          taxable: true,
          NOT: {
            productTaxRules: {
              some: {
                taxRuleId: taxRuleId
              }
            }
          }
        },
        select: { id: true }
      });

      if (allProducts.length > 0) {
        await prisma.productTaxRule.createMany({
          data: allProducts.map(product => ({
            productId: product.id,
            taxRuleId: taxRuleId
          })),
          skipDuplicates: true
        });
      }
    }

    // Update tax rule
    const updatedTaxRule = await prisma.taxRule.update({
      where: { id: taxRuleId },
      data: updateData
    });

    return updatedTaxRule;
  }

  /**
   * Delete tax rule
   * @param {String} taxRuleId - Tax rule ID
   * @returns {Boolean} Success status
   */
  async deleteTaxRule(taxRuleId) {
    // Check if tax rule exists
    const taxRule = await prisma.taxRule.findUnique({
      where: { id: taxRuleId }
    });

    if (!taxRule) {
      throw new Error('Tax rule not found');
    }

    // Delete tax rule (cascade will handle product tax rules)
    await prisma.taxRule.delete({
      where: { id: taxRuleId }
    });

    return true;
  }

  /**
   * Assign tax rule to products
   * @param {String} taxRuleId - Tax rule ID
   * @param {Array} productIds - Array of product IDs
   * @returns {Object} Assignment result
   */
  async assignTaxToProducts(taxRuleId, productIds) {
    // Check if tax rule exists
    const taxRule = await prisma.taxRule.findUnique({
      where: { id: taxRuleId }
    });

    if (!taxRule) {
      throw new Error('Tax rule not found');
    }

    // Verify all products exist and are taxable
    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        taxable: true
      }
    });

    if (products.length !== productIds.length) {
      throw new Error('Some products not found or are not taxable');
    }

    // Create product tax rules
    const result = await prisma.productTaxRule.createMany({
      data: productIds.map(productId => ({
        productId,
        taxRuleId
      })),
      skipDuplicates: true
    });

    return {
      assigned: result.count,
      message: `Tax rule assigned to ${result.count} product(s)`
    };
  }

  /**
   * Remove tax rule from products
   * @param {String} taxRuleId - Tax rule ID
   * @param {Array} productIds - Array of product IDs
   * @returns {Object} Removal result
   */
  async removeTaxFromProducts(taxRuleId, productIds) {
    // Check if tax rule exists
    const taxRule = await prisma.taxRule.findUnique({
      where: { id: taxRuleId }
    });

    if (!taxRule) {
      throw new Error('Tax rule not found');
    }

    // Remove product tax rules
    const result = await prisma.productTaxRule.deleteMany({
      where: {
        taxRuleId,
        productId: { in: productIds }
      }
    });

    return {
      removed: result.count,
      message: `Tax rule removed from ${result.count} product(s)`
    };
  }

  /**
   * Get tax types
   * @returns {Array} Available tax types
   */
  getTaxTypes() {
    return [
      { value: 'VAT', label: 'Value Added Tax (VAT)', commonRate: 12.5 },
      { value: 'SALES_TAX', label: 'Sales Tax', commonRate: 5 },
      { value: 'NHIL', label: 'National Health Insurance Levy (NHIL)', commonRate: 2.5 },
      { value: 'GETFUND', label: 'Ghana Education Trust Fund (GETFUND)', commonRate: 2.5 },
      { value: 'COVID_LEVY', label: 'COVID-19 Health Recovery Levy', commonRate: 1 },
      { value: 'CUSTOM', label: 'Custom Tax', commonRate: 0 },
      { value: 'OTHER', label: 'Other', commonRate: 0 }
    ];
  }

  /**
   * Calculate tax for a product
   * @param {String} productId - Product ID
   * @param {Number} amount - Amount to calculate tax on
   * @returns {Object} Tax calculation
   */
  async calculateProductTax(productId, amount) {
    // Get product with tax rules
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        productTaxRules: {
          where: {
            taxRule: {
              isActive: true
            }
          },
          include: {
            taxRule: true
          }
        }
      }
    });

    if (!product) {
      throw new Error('Product not found');
    }

    if (!product.taxable) {
      return {
        subtotal: amount,
        taxes: [],
        totalTax: 0,
        total: amount
      };
    }

    const taxes = product.productTaxRules.map(ptr => {
      const taxAmount = (amount * ptr.taxRule.rate) / 100;
      return {
        taxRuleId: ptr.taxRule.id,
        name: ptr.taxRule.name,
        type: ptr.taxRule.taxType,
        rate: ptr.taxRule.rate,
        amount: taxAmount
      };
    });

    const totalTax = taxes.reduce((sum, tax) => sum + tax.amount, 0);

    return {
      subtotal: amount,
      taxes,
      totalTax,
      total: amount + totalTax
    };
  }
}

module.exports = new TaxService();