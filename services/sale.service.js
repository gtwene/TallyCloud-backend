const prisma = require('../config/database');

class SaleService {
  /**
   * Generate unique receipt number
   * @returns {String} Receipt number
   */
  async generateReceiptNumber() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    // Get today's sale count
    const startOfDay = new Date(date.setHours(0, 0, 0, 0));
    const endOfDay = new Date(date.setHours(23, 59, 59, 999));
    
    const todaySalesCount = await prisma.sale.count({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay
        }
      }
    });
    
    const sequence = String(todaySalesCount + 1).padStart(4, '0');
    return `RCT-${year}${month}${day}-${sequence}`;
  }

  /**
   * Calculate sale totals
   * @param {Array} items - Sale items
   * @param {Number} manualDiscount - Manual discount amount
   * @param {Number} tipAmount - Tip amount
   * @returns {Object} Calculated totals
   */
  async calculateSaleTotals(items, manualDiscount = 0, tipAmount = 0) {
    let subtotal = 0;
    let totalTax = 0;
    const itemsWithTax = [];

    for (const item of items) {
      const itemSubtotal = item.quantity * item.unitPrice;
      subtotal += itemSubtotal;

      // Get product tax rules
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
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

      let itemTaxAmount = 0;
      const itemTaxes = [];

      if (product && product.taxable) {
        for (const ptr of product.productTaxRules) {
          const taxAmount = (itemSubtotal * ptr.taxRule.rate) / 100;
          itemTaxAmount += taxAmount;
          totalTax += taxAmount;

          itemTaxes.push({
            taxRuleId: ptr.taxRule.id,
            taxName: ptr.taxRule.name,
            taxRate: ptr.taxRule.rate,
            taxAmount: taxAmount
          });
        }
      }

      itemsWithTax.push({
        ...item,
        subtotal: itemSubtotal,
        taxAmount: itemTaxAmount,
        taxes: itemTaxes,
        totalAmount: itemSubtotal + itemTaxAmount
      });
    }

    const totalAmount = subtotal + totalTax - manualDiscount + tipAmount;

    return {
      subtotal,
      taxAmount: totalTax,
      discountAmount: manualDiscount,
      tipAmount,
      totalAmount,
      itemsWithTax
    };
  }

  /**
   * Process a new sale
   * @param {Object} saleData - Sale data
   * @param {String} cashierId - Cashier user ID
   * @returns {Object} Created sale
   */
  async processSale(saleData, cashierId) {
    const {
      items,
      payments,
      discountRuleId,
      manualDiscount = 0,
      tipAmount = 0,
      customerName,
      customerPhone,
      customerEmail,
      notes
    } = saleData;

    // Validate all products exist and have sufficient stock
    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        include: { variants: true }
      });

      if (!product) {
        throw new Error(`Product not found: ${item.productId}`);
      }

      if (!product.isActive) {
        throw new Error(`Product is not active: ${product.name}`);
      }

      // Check stock
      if (product.trackInventory) {
        if (item.productVariantId) {
          const variant = product.variants.find(v => v.id === item.productVariantId);
          if (!variant) {
            throw new Error(`Product variant not found`);
          }
          if (variant.currentStock < item.quantity) {
            throw new Error(`Insufficient stock for ${product.name} - ${variant.name}`);
          }
        } else {
          if (product.currentStock < item.quantity) {
            throw new Error(`Insufficient stock for ${product.name}`);
          }
        }
      }
    }

    // Validate payment methods
    for (const payment of payments) {
      const paymentMethod = await prisma.paymentMethod.findUnique({
        where: { id: payment.paymentMethodId }
      });

      if (!paymentMethod) {
        throw new Error(`Payment method not found`);
      }

      if (!paymentMethod.isActive) {
        throw new Error(`Payment method is not active: ${paymentMethod.name}`);
      }

      if (paymentMethod.requiresReference && !payment.reference) {
        throw new Error(`Payment reference is required for ${paymentMethod.name}`);
      }
    }

    // Calculate totals
    const totals = await this.calculateSaleTotals(items, manualDiscount, tipAmount);

    // Validate payment amount
    const totalPaid = payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
    if (totalPaid < totals.totalAmount) {
      throw new Error(`Insufficient payment. Required: ${totals.totalAmount}, Received: ${totalPaid}`);
    }

    const changeAmount = totalPaid - totals.totalAmount;

    // Generate receipt number
    const receiptNumber = await this.generateReceiptNumber();

    // Create sale with transaction (increased timeout for inventory logging)
    const sale = await prisma.$transaction(async (tx) => {
      // Create sale
      const newSale = await tx.sale.create({
        data: {
          receiptNumber,
          subtotal: totals.subtotal,
          taxAmount: totals.taxAmount,
          discountAmount: totals.discountAmount,
          tipAmount: totals.tipAmount,
          totalAmount: totals.totalAmount,
          paidAmount: totalPaid,
          changeAmount: changeAmount,
          paymentStatus: 'COMPLETED',
          customerName,
          customerPhone,
          customerEmail,
          notes,
          cashierId
        }
      });

      // Batch fetch all products at once for performance
      const productIds = totals.itemsWithTax.map(item => item.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds } }
      });
      const productMap = products.reduce((acc, p) => {
        acc[p.id] = p;
        return acc;
      }, {});

      // Prepare batch data
      const saleItemsData = [];
      const inventoryLogsData = [];
      const saleTaxesData = [];
      const stockUpdates = [];

      // Process all items
      for (const item of totals.itemsWithTax) {
        const product = productMap[item.productId];

        // Prepare sale item data
        saleItemsData.push({
          saleId: newSale.id,
          productId: item.productId,
          productVariantId: item.productVariantId || null,
          productName: product.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.subtotal,
          taxAmount: item.taxAmount,
          discountAmount: 0,
          totalAmount: item.totalAmount
        });

        // Prepare stock update
        if (product.trackInventory) {
          stockUpdates.push({
            id: item.productId,
            quantity: item.quantity,
            currentStock: product.currentStock
          });

          // Prepare inventory log data
          inventoryLogsData.push({
            productId: item.productId,
            actionType: 'STOCK_OUT',
            quantity: item.quantity,
            previousStock: product.currentStock,
            newStock: product.currentStock - item.quantity,
            reason: `Sale: ${receiptNumber}`,
            userId: cashierId
          });
        }

        // Prepare sale taxes data
        for (const tax of item.taxes) {
          saleTaxesData.push({
            saleId: newSale.id,
            taxRuleId: tax.taxRuleId,
            taxName: tax.taxName,
            taxRate: tax.taxRate,
            taxAmount: tax.taxAmount
          });
        }
      }

      // Batch create sale items
      await tx.saleItem.createMany({
        data: saleItemsData
      });

      // Batch update stock
      for (const update of stockUpdates) {
        await tx.product.update({
          where: { id: update.id },
          data: {
            currentStock: {
              decrement: update.quantity
            }
          }
        });
      }

      // Batch create inventory logs
      if (inventoryLogsData.length > 0) {
        await tx.inventoryLog.createMany({
          data: inventoryLogsData
        });
      }

      // Batch create sale taxes
      if (saleTaxesData.length > 0) {
        await tx.saleTax.createMany({
          data: saleTaxesData
        });
      }

      // Create payments (already optimized - no change needed)
      for (const payment of payments) {
        await tx.payment.create({
          data: {
            saleId: newSale.id,
            paymentMethodId: payment.paymentMethodId,
            amount: payment.amount,
            reference: payment.reference || null,
            notes: payment.notes || null
          }
        });
      }

      // Create sale discount if applicable
      if (manualDiscount > 0) {
        await tx.saleDiscount.create({
          data: {
            saleId: newSale.id,
            discountRuleId: discountRuleId || null,
            discountName: 'Manual Discount',
            discountType: 'FIXED_AMOUNT',
            discountValue: manualDiscount,
            discountAmount: manualDiscount
          }
        });
      }

      return newSale;
    }, {
      maxWait: 15000,
      timeout: 30000 // 30 seconds timeout for remote PostgreSQL
    });

    // Fetch complete sale with relations
    return await this.getSaleById(sale.id);
  }

  /**
   * Get all sales with filters
   * @param {Object} filters - Filter options
   * @returns {Object} Paginated sales
   */
  async getAllSales(filters = {}) {
    const {
      page = 1,
      limit = 10,
      startDate,
      endDate,
      cashierId,
      paymentStatus,
      search = ''
    } = filters;

    // Convert to integers
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    // Build where clause
    const where = {};

    // Date range filter
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    // Cashier filter
    if (cashierId) {
      where.cashierId = cashierId;
    }

    // Payment status filter
    if (paymentStatus) {
      where.paymentStatus = paymentStatus;
    }

    // Search filter (receipt number, customer name, phone)
    if (search) {
      where.OR = [
        { receiptNumber: { contains: search } },
        { customerName: { contains: search } },
        { customerPhone: { contains: search } }
      ];
    }

    const [sales, total] = await Promise.all([
      prisma.sale.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: {
          cashier: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true
            }
          },
          saleItems: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  sku: true
                }
              }
            }
          },
          payments: {
            include: {
              paymentMethod: {
                select: {
                  id: true,
                  name: true
                }
              }
            }
          }
        }
      }),
      prisma.sale.count({ where })
    ]);

    return {
      sales,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    };
  }

  /**
   * Get sale by ID
   * @param {String} saleId - Sale ID
   * @returns {Object} Sale
   */
  async getSaleById(saleId) {
    const sale = await prisma.sale.findUnique({
      where: { id: saleId },
      include: {
        cashier: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true
          }
        },
        saleItems: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
                image: true
              }
            },
            productVariant: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        payments: {
          include: {
            paymentMethod: {
              select: {
                id: true,
                name: true,
                icon: true
              }
            }
          }
        },
        saleTaxes: {
          include: {
            taxRule: {
              select: {
                id: true,
                name: true,
                taxType: true
              }
            }
          }
        },
        saleDiscounts: true
      }
    });

    if (!sale) {
      throw new Error('Sale not found');
    }

    return sale;
  }

  /**
   * Get sales summary/statistics
   * @param {Object} filters - Filter options
   * @returns {Object} Sales statistics
   */
  async getSalesSummary(filters = {}) {
    const { startDate, endDate, cashierId } = filters;

    const where = {};

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    if (cashierId) {
      where.cashierId = cashierId;
    }

    const [totalSales, completedSales, aggregates] = await Promise.all([
      prisma.sale.count({ where }),
      prisma.sale.count({ 
        where: { ...where, paymentStatus: 'COMPLETED' } 
      }),
      prisma.sale.aggregate({
        where,
        _sum: {
          totalAmount: true,
          taxAmount: true,
          discountAmount: true,
          tipAmount: true
        },
        _avg: {
          totalAmount: true
        }
      })
    ]);

    return {
      totalSales,
      completedSales,
      totalRevenue: aggregates._sum.totalAmount || 0,
      totalTax: aggregates._sum.taxAmount || 0,
      totalDiscount: aggregates._sum.discountAmount || 0,
      totalTips: aggregates._sum.tipAmount || 0,
      averageSale: aggregates._avg.totalAmount || 0
    };
  }
}

module.exports = new SaleService();