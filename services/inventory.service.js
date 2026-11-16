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
    }, {
      maxWait: 15000,
      timeout: 30000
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

    // Parse pagination params to integers
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;
    const skip = (pageNum - 1) * limitNum;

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
        take: limitNum,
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
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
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

  /**
   * Bulk stock-in from invoice extraction
   * @param {Array} items - Array of invoice items
   * @param {String} userId - User ID
   * @returns {Object} Results with created/updated/errors
   */
  async bulkStockInFromInvoice(items, userId) {
    const results = {
      updated: [],
      created: [],
      errors: []
    };

    try {
      // Get or create "Uncategorized" category
      let defaultCategory = await prisma.category.findFirst({
        where: { name: 'Uncategorized' }
      });

      if (!defaultCategory) {
        console.log('Creating Uncategorized category...');
        defaultCategory = await prisma.category.create({
          data: {
            name: 'Uncategorized',
            description: 'Products from invoice extraction',
            isActive: true
          }
        });
        console.log('Uncategorized category created:', defaultCategory.id);
      } else {
        console.log('Using existing Uncategorized category:', defaultCategory.id);
      }

      for (const item of items) {
        try {
          console.log(`Processing item: ${item.name}`);
          
          // Find product by name (case-insensitive search, tenant-scoped)
          const product = await prisma.product.findFirst({
            where: {
              name: {
                equals: item.name,
                mode: 'insensitive'
              }
            }
          });

          if (product) {
            console.log(`Product found: ${product.name}, updating stock...`);
            
            // ✅ Product exists - update stock
            const previousStock = product.currentStock;
            const newStock = previousStock + item.quantity;

            // Update in transaction
            await prisma.$transaction(async (tx) => {
              // Update product stock and cost price
              await tx.product.update({
                where: { id: product.id },
                data: { 
                  currentStock: newStock,
                  costPrice: item.price // Update cost price from invoice
                }
              });

              // Create inventory log
              await tx.inventoryLog.create({
                data: {
                  productId: product.id,
                  actionType: 'STOCK_IN',
                  quantity: item.quantity,
                  previousStock,
                  newStock,
                  reason: 'Invoice extraction - existing product',
                  notes: `Stock added from invoice: ${item.name} @ GHS ${item.price} each`,
                  userId
                }
              });
            }, {
              maxWait: 15000,
              timeout: 30000
            });

            console.log(`Product updated successfully: ${product.name}`);
            
            results.updated.push({
              productId: product.id,
              name: item.name,
              quantity: item.quantity,
              price: item.price,
              action: 'updated'
            });
          } else {
            console.log(`Product not found: ${item.name}, creating new product...`);
            
            // ✅ Product doesn't exist - create new product
            const newProduct = await prisma.$transaction(async (tx) => {
              // Create the product
              const createdProduct = await tx.product.create({
                data: {
                  name: item.name,
                  sku: item.sku || `INV-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                  categoryId: defaultCategory.id,
                  basePrice: item.price,
                  costPrice: item.price,
                  sellingPrice: parseFloat((item.price * 1.2).toFixed(2)), // 20% markup
                  currentStock: item.quantity,
                  minStock: 5, // Default minimum stock
                  trackInventory: true,
                  taxable: true,
                  isActive: true,
                  createdById: userId
                }
              });

              console.log(`Product created: ${createdProduct.name} (${createdProduct.id})`);

              // Create inventory log for new product
              await tx.inventoryLog.create({
                data: {
                  productId: createdProduct.id,
                  actionType: 'STOCK_IN',
                  quantity: item.quantity,
                  previousStock: 0,
                  newStock: item.quantity,
                  reason: 'Invoice extraction - new product',
                  notes: `New product created from invoice: ${item.name} @ GHS ${item.price} each. Selling price set to GHS ${createdProduct.sellingPrice} (20% markup)`,
                  userId
                }
              });

              return createdProduct;
            }, {
              maxWait: 15000,
              timeout: 30000
            });

            console.log(`Product and inventory log created successfully for: ${newProduct.name}`);

            results.created.push({
              productId: newProduct.id,
              name: item.name,
              sku: newProduct.sku,
              quantity: item.quantity,
              costPrice: item.price,
              sellingPrice: newProduct.sellingPrice,
              action: 'created'
            });
          }
        } catch (error) {
          console.error(`❌ Error processing item ${item.name}:`, error);
          results.errors.push({
            name: item.name,
            error: error.message
          });
        }
      }
    } catch (error) {
      console.error('❌ Fatal error in bulkStockInFromInvoice:', error);
      throw error;
    }

    return results;
  }
}

module.exports = new InventoryService();