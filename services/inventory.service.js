const prisma = require('../config/database');

class InventoryService {
  /**
   * Adjust product stock
   * @param {Object} adjustmentData - Stock adjustment data
   * @param {String} userId - User making the adjustment
   * @returns {Object} Updated product and inventory log
   */
  async adjustStock(adjustmentData, userId) {
    const { productId, actionType, quantity, reason, notes } = adjustmentData;

    // Get product
    const product = await prisma.product.findUnique({
      where: { id: productId }
    });

    if (!product) {
      throw new Error('Product not found');
    }

    if (!product.trackInventory) {
      throw new Error('This product does not track inventory');
    }

    const previousStock = product.currentStock;
    let newStock = previousStock;

    // Calculate new stock based on action type
    switch (actionType) {
      case 'STOCK_IN':
      case 'RETURNED':
        newStock = previousStock + quantity;
        break;
      
      case 'STOCK_OUT':
      case 'DAMAGED':
      case 'EXPIRED':
        newStock = previousStock - quantity;
        if (newStock < 0) {
          // Check if negative inventory is allowed
          const businessConfig = await prisma.businessConfig.findFirst();
          if (!businessConfig || !businessConfig.allowNegativeInventory) {
            throw new Error('Insufficient stock. Cannot reduce below zero.');
          }
        }
        break;
      
      case 'ADJUSTMENT':
        // For adjustment, quantity can be positive or negative
        newStock = quantity;
        break;
      
      default:
        throw new Error('Invalid action type');
    }

    // Update product stock and create log in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Update product stock
      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: { currentStock: newStock }
      });

      // Create inventory log
      const inventoryLog = await tx.inventoryLog.create({
        data: {
          productId,
          actionType,
          quantity,
          previousStock,
          newStock,
          reason,
          notes,
          userId
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true
            }
          },
          user: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true
            }
          }
        }
      });

      return { updatedProduct, inventoryLog };
    });

    return result;
  }

  /**
   * Get inventory logs with filters
   * @param {Object} filters - Filter options
   * @returns {Object} Paginated inventory logs
   */
  async getInventoryLogs(filters = {}) {
    const {
      page = 1,
      limit = 10,
      productId,
      actionType,
      userId,
      startDate,
      endDate
    } = filters;

    const skip = (page - 1) * limit;

    // Build where clause
    const where = {};

    if (productId) {
      where.productId = productId;
    }

    if (actionType) {
      where.actionType = actionType;
    }

    if (userId) {
      where.userId = userId;
    }

    // Date range filter
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const [logs, total] = await Promise.all([
      prisma.inventoryLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              image: true
            }
          },
          user: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true
            }
          }
        }
      }),
      prisma.inventoryLog.count({ where })
    ]);

    return {
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get inventory summary
   * @returns {Object} Inventory statistics
   */
  async getInventorySummary() {
    const [
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      totalStockValue
    ] = await Promise.all([
      prisma.product.count({
        where: {
          trackInventory: true,
          isActive: true
        }
      }),
      prisma.product.count({
        where: {
          trackInventory: true,
          isActive: true,
          currentStock: {
            lte: prisma.product.fields.minStock
          }
        }
      }),
      prisma.product.count({
        where: {
          trackInventory: true,
          isActive: true,
          currentStock: 0
        }
      }),
      prisma.product.aggregate({
        where: {
          trackInventory: true,
          isActive: true
        },
        _sum: {
          currentStock: true
        }
      })
    ]);

    // Calculate total value (quantity * cost price)
    const products = await prisma.product.findMany({
      where: {
        trackInventory: true,
        isActive: true,
        costPrice: { not: null }
      },
      select: {
        currentStock: true,
        costPrice: true
      }
    });

    const inventoryValue = products.reduce((sum, product) => {
      return sum + (product.currentStock * parseFloat(product.costPrice || 0));
    }, 0);

    return {
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      totalStockQuantity: totalStockValue._sum.currentStock || 0,
      totalInventoryValue: inventoryValue
    };
  }

  /**
   * Get products needing reorder
   * @returns {Array} Products below reorder point
   */
  async getProductsNeedingReorder() {
    const products = await prisma.product.findMany({
      where: {
        trackInventory: true,
        isActive: true,
        reorderPoint: { not: null },
        currentStock: {
          lte: prisma.product.fields.reorderPoint
        }
      },
      include: {
        category: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: {
        currentStock: 'asc'
      }
    });

    return products;
  }

  /**
   * Get stock movement report
   * @param {Object} filters - Filter options
   * @returns {Object} Stock movement statistics
   */
  async getStockMovementReport(filters = {}) {
    const { startDate, endDate, productId } = filters;

    const where = {};

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    if (productId) {
      where.productId = productId;
    }

    const [
      stockInCount,
      stockOutCount,
      damagedCount,
      adjustmentCount,
      stockInTotal,
      stockOutTotal
    ] = await Promise.all([
      prisma.inventoryLog.count({
        where: { ...where, actionType: 'STOCK_IN' }
      }),
      prisma.inventoryLog.count({
        where: { ...where, actionType: 'STOCK_OUT' }
      }),
      prisma.inventoryLog.count({
        where: { ...where, actionType: 'DAMAGED' }
      }),
      prisma.inventoryLog.count({
        where: { ...where, actionType: 'ADJUSTMENT' }
      }),
      prisma.inventoryLog.aggregate({
        where: { ...where, actionType: 'STOCK_IN' },
        _sum: { quantity: true }
      }),
      prisma.inventoryLog.aggregate({
        where: { ...where, actionType: 'STOCK_OUT' },
        _sum: { quantity: true }
      })
    ]);

    return {
      stockIn: {
        count: stockInCount,
        totalQuantity: stockInTotal._sum.quantity || 0
      },
      stockOut: {
        count: stockOutCount,
        totalQuantity: stockOutTotal._sum.quantity || 0
      },
      damaged: {
        count: damagedCount
      },
      adjustments: {
        count: adjustmentCount
      }
    };
  }
}

module.exports = new InventoryService();