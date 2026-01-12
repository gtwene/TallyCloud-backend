const prisma = require('../config/database');

/**
 * AI Intelligence Service
 * Simple functions that get business data from database
 * These will be called by OpenAI to answer user questions
 */

class AIIntelligenceService {
  
  /**
   * Get top selling products for a date range
   * @param {String} startDate - Start date (YYYY-MM-DD)
   * @param {String} endDate - End date (YYYY-MM-DD)
   * @param {Number} limit - How many products to return (default 10)
   * @returns {Array} Top selling products with quantity and revenue
   */
  async getTopProducts(startDate, endDate, limit = 10) {
    try {
      console.log('🔍 Getting top products:', { startDate, endDate, limit });

      const topProducts = await prisma.$queryRaw`
        SELECT 
          p.name as productName,
          p.sku,
          SUM(si.quantity) as totalQuantitySold,
          SUM(si.totalAmount) as totalRevenue,
          AVG(si.unitPrice) as averagePrice
        FROM sale_items si
        JOIN products p ON si.productId = p.id
        JOIN sales s ON si.saleId = s.id
        WHERE s.createdAt >= ${startDate} 
          AND s.createdAt <= ${endDate}
          AND s.paymentStatus = 'COMPLETED'
        GROUP BY p.id, p.name, p.sku
        ORDER BY totalQuantitySold DESC
        LIMIT ${limit}
      `;

      console.log('✅ Found top products:', topProducts.length);
      return topProducts;
    } catch (error) {
      console.error('❌ Error getting top products:', error);
      throw error;
    }
  }

  /**
   * Get products with low stock (below minimum level)
   * @returns {Array} Products that need restocking
   */
  async getLowStockProducts() {
    try {
      console.log('🔍 Getting low stock products...');

      // Use raw SQL to compare currentStock with minStock
      const lowStockProducts = await prisma.$queryRaw`
        SELECT 
          p.id,
          p.name,
          p.sku,
          p.currentStock,
          p.minStock,
          p.reorderPoint,
          c.name as categoryName
        FROM products p
        LEFT JOIN categories c ON p.categoryId = c.id
        WHERE p.trackInventory = true
          AND p.isActive = true
          AND (p.currentStock <= p.minStock OR p.currentStock = 0)
        ORDER BY p.currentStock ASC
        LIMIT 20
      `;

      console.log('✅ Found low stock products:', lowStockProducts.length);
      return lowStockProducts;
    } catch (error) {
      console.error('❌ Error getting low stock products:', error);
      throw error;
    }
  }

  /**
   * Get sales summary for a date range
   * @param {String} startDate - Start date (YYYY-MM-DD)
   * @param {String} endDate - End date (YYYY-MM-DD)
   * @returns {Object} Sales statistics
   */
  async getSalesSummary(startDate, endDate) {
    try {
      console.log('🔍 Getting sales summary:', { startDate, endDate });

      // Get sales totals
      const salesData = await prisma.sale.aggregate({
        where: {
          createdAt: {
            gte: new Date(startDate),
            lte: new Date(endDate)
          },
          paymentStatus: 'COMPLETED'
        },
        _sum: {
          subtotal: true,
          taxAmount: true,
          discountAmount: true,
          totalAmount: true
        },
        _count: {
          id: true
        }
      });

      // Get number of sales with customer info
      const salesWithCustomers = await prisma.sale.count({
        where: {
          createdAt: {
            gte: new Date(startDate),
            lte: new Date(endDate)
          },
          paymentStatus: 'COMPLETED',
          customerName: {
            not: null
          }
        }
      });

      // Get total items sold
      const itemsSold = await prisma.saleItem.aggregate({
        where: {
          sale: {
            createdAt: {
              gte: new Date(startDate),
              lte: new Date(endDate)
            },
            paymentStatus: 'COMPLETED'
          }
        },
        _sum: {
          quantity: true
        }
      });

      const summary = {
        totalSales: salesData._sum.totalAmount || 0,
        totalTransactions: salesData._count.id || 0,
        averageTransaction: salesData._count.id > 0 
          ? (salesData._sum.totalAmount || 0) / salesData._count.id 
          : 0,
        totalTax: salesData._sum.taxAmount || 0,
        totalDiscount: salesData._sum.discountAmount || 0,
        salesWithCustomers: salesWithCustomers,
        totalItemsSold: itemsSold._sum.quantity || 0
      };

      console.log('✅ Sales summary calculated:', summary);
      return summary;
    } catch (error) {
      console.error('❌ Error getting sales summary:', error);
      throw error;
    }
  }

  /**
   * Get today's sales (quick helper function)
   * @returns {Object} Today's sales summary
   */
  async getTodaysSales() {
    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0)).toISOString();
    const endOfDay = new Date(today.setHours(23, 59, 59, 999)).toISOString();
    
    return this.getSalesSummary(startOfDay, endOfDay);
  }

  /**
   * Get yesterday's sales (quick helper function)
   * @returns {Object} Yesterday's sales summary
   */
  async getYesterdaysSales() {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const startOfDay = new Date(yesterday.setHours(0, 0, 0, 0)).toISOString();
    const endOfDay = new Date(yesterday.setHours(23, 59, 59, 999)).toISOString();
    
    return this.getSalesSummary(startOfDay, endOfDay);
  }

  /**
   * Compare today vs yesterday sales
   * @returns {Object} Comparison with growth percentage
   */
  async compareTodayVsYesterday() {
    try {
      console.log('🔍 Comparing today vs yesterday...');

      const today = await this.getTodaysSales();
      const yesterday = await this.getYesterdaysSales();

      const salesGrowth = yesterday.totalSales > 0 
        ? ((today.totalSales - yesterday.totalSales) / yesterday.totalSales * 100).toFixed(1)
        : 'N/A';

      const transactionGrowth = yesterday.totalTransactions > 0
        ? ((today.totalTransactions - yesterday.totalTransactions) / yesterday.totalTransactions * 100).toFixed(1)
        : 'N/A';

      const comparison = {
        today: {
          sales: today.totalSales,
          transactions: today.totalTransactions,
          averageTransaction: today.averageTransaction
        },
        yesterday: {
          sales: yesterday.totalSales,
          transactions: yesterday.totalTransactions,
          averageTransaction: yesterday.averageTransaction
        },
        growth: {
          salesPercent: salesGrowth,
          transactionsPercent: transactionGrowth,
          salesDifference: today.totalSales - yesterday.totalSales,
          transactionsDifference: today.totalTransactions - yesterday.totalTransactions
        }
      };

      console.log('✅ Comparison completed:', comparison);
      return comparison;
    } catch (error) {
      console.error('❌ Error comparing days:', error);
      throw error;
    }
  }

  /**
   * Get business health snapshot
   * @returns {Object} Overall business metrics
   */
  async getBusinessSnapshot() {
    try {
      console.log('🔍 Getting business snapshot...');

      const today = await this.getTodaysSales();
      const lowStock = await this.getLowStockProducts();
      
      // Get last 7 days performance
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const weekPerformance = await this.getSalesSummary(
        weekAgo.toISOString(), 
        new Date().toISOString()
      );

      const snapshot = {
        todaySales: today.totalSales,
        todayTransactions: today.totalTransactions,
        weekSales: weekPerformance.totalSales,
        weekTransactions: weekPerformance.totalTransactions,
        weekAvgDaily: weekPerformance.totalTransactions > 0 
          ? (weekPerformance.totalSales / 7).toFixed(2)
          : 0,
        lowStockCount: lowStock.length,
        lowStockItems: lowStock.slice(0, 3).map(p => p.name)
      };

      console.log('✅ Snapshot completed:', snapshot);
      return snapshot;
    } catch (error) {
      console.error('❌ Error getting snapshot:', error);
      throw error;
    }
  }
}

module.exports = new AIIntelligenceService();