const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Analytics Service
 * Simple statistical predictions (can upgrade to ML later)
 */
class AnalyticsService {
  /**
   * Get sales overview
   */
  async getSalesOverview({ startDate, endDate }) {
    try {
      const start = startDate ? new Date(startDate) : new Date(new Date().setHours(0, 0, 0, 0));
      const end = endDate ? new Date(endDate) : new Date(new Date().setHours(23, 59, 59, 999));

      // Total sales
      const totalSales = await prisma.sale.count({
        where: {
          createdAt: { gte: start, lte: end },
          paymentStatus: 'COMPLETED'
        }
      });

      // Total revenue
      const revenue = await prisma.sale.aggregate({
        where: {
          createdAt: { gte: start, lte: end },
          paymentStatus: 'COMPLETED'
        },
        _sum: { totalAmount: true }
      });

      // Total items sold
      const itemsSold = await prisma.saleItem.aggregate({
        where: {
          sale: {
            createdAt: { gte: start, lte: end },
            paymentStatus: 'COMPLETED'
          }
        },
        _sum: { quantity: true }
      });

      // Average sale value
      const avgSaleValue = totalSales > 0 
        ? parseFloat(revenue._sum.totalAmount || 0) / totalSales 
        : 0;

      return {
        totalSales,
        totalRevenue: parseFloat(revenue._sum.totalAmount || 0),
        totalItems: parseInt(itemsSold._sum.quantity || 0),
        averageSaleValue: avgSaleValue,
        period: { start, end }
      };
    } catch (error) {
      console.error('Get sales overview error:', error);
      throw error;
    }
  }

  /**
   * Get today's sales forecast based on historical data
   */
  async getTodayForecast() {
    try {
      const today = new Date();
      const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
      const currentHour = today.getHours();

      // Get same day of week for last 4 weeks
      const forecasts = [];
      for (let i = 1; i <= 4; i++) {
        const pastDate = new Date(today);
        pastDate.setDate(pastDate.getDate() - (7 * i));
        pastDate.setHours(0, 0, 0, 0);
        
        const endDate = new Date(pastDate);
        endDate.setHours(23, 59, 59, 999);

        const daySales = await prisma.sale.aggregate({
          where: {
            createdAt: { gte: pastDate, lte: endDate },
            paymentStatus: 'COMPLETED'
          },
          _sum: { totalAmount: true },
          _count: true
        });

        forecasts.push({
          revenue: parseFloat(daySales._sum.totalAmount || 0),
          transactions: daySales._count
        });
      }

      // Calculate average
      const avgRevenue = forecasts.reduce((sum, f) => sum + f.revenue, 0) / forecasts.length;
      const avgTransactions = Math.round(forecasts.reduce((sum, f) => sum + f.transactions, 0) / forecasts.length);

      // Get today's sales so far
      const todayStart = new Date(today.setHours(0, 0, 0, 0));
      const now = new Date();

      const todaySales = await prisma.sale.aggregate({
        where: {
          createdAt: { gte: todayStart, lte: now },
          paymentStatus: 'COMPLETED'
        },
        _sum: { totalAmount: true },
        _count: true
      });

      const currentRevenue = parseFloat(todaySales._sum.totalAmount || 0);
      const currentTransactions = todaySales._count;

      // Simple prediction: if we're at hour X, forecast based on progress
      const hoursElapsed = currentHour;
      const totalHours = 24;
      const progressPercentage = hoursElapsed / totalHours;
      
      let forecastedRevenue = avgRevenue;
      if (progressPercentage > 0 && currentRevenue > 0) {
        // Adjust forecast based on current performance
        const currentPace = currentRevenue / progressPercentage;
        forecastedRevenue = (currentPace + avgRevenue) / 2; // Average between pace and historical
      }

      return {
        forecastedRevenue: forecastedRevenue,
        forecastedTransactions: avgTransactions,
        currentRevenue: currentRevenue,
        currentTransactions: currentTransactions,
        confidence: forecasts.length >= 3 ? 85 : 65,
        peakHours: await this.getPeakHours(7),
        progress: {
          percentage: Math.round((currentRevenue / forecastedRevenue) * 100),
          hoursElapsed: hoursElapsed,
          hoursRemaining: totalHours - hoursElapsed
        }
      };
    } catch (error) {
      console.error('Get today forecast error:', error);
      throw error;
    }
  }

  /**
   * Get top selling products
   */
  async getTopSellingProducts(limit = 10, days = 30) {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const topProducts = await prisma.$queryRawUnsafe(`
        SELECT 
          si.productId,
          p.name as productName,
          p.sellingPrice as price,
          p.image,
          p.currentStock,
          SUM(si.quantity) as totalSold,
          SUM(si.totalAmount) as totalRevenue,
          COUNT(DISTINCT si.saleId) as numberOfSales
        FROM sale_items si
        INNER JOIN products p ON si.productId = p.id
        INNER JOIN sales s ON si.saleId = s.id
        WHERE s.createdAt >= ?
          AND s.paymentStatus = 'COMPLETED'
          AND p.isActive = 1
        GROUP BY si.productId, p.name, p.sellingPrice, p.image, p.currentStock
        ORDER BY totalSold DESC
        LIMIT ?
      `, startDate, limit);

      return topProducts.map(product => ({
        productId: product.productId,
        productName: product.productName,
        price: parseFloat(product.price),
        image: product.image,
        currentStock: parseInt(product.currentStock),
        totalSold: parseInt(product.totalSold),
        totalRevenue: parseFloat(product.totalRevenue),
        numberOfSales: parseInt(product.numberOfSales),
        averagePerSale: parseFloat(product.totalSold) / parseInt(product.numberOfSales)
      }));
    } catch (error) {
      console.error('Get top selling products error:', error);
      throw error;
    }
  }

  /**
   * Get slow moving products
   */
  async getSlowMovingProducts(limit = 10, days = 30) {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const slowMovers = await prisma.$queryRawUnsafe(`
        SELECT 
          p.id as productId,
          p.name as productName,
          p.sellingPrice as price,
          p.image,
          p.currentStock,
          COALESCE(SUM(si.quantity), 0) as totalSold,
          COUNT(DISTINCT si.saleId) as numberOfSales
        FROM products p
        LEFT JOIN sale_items si ON p.id = si.productId 
          AND si.createdAt >= ?
        WHERE p.isActive = 1
          AND p.trackInventory = 1
          AND p.currentStock > 0
        GROUP BY p.id, p.name, p.sellingPrice, p.image, p.currentStock
        HAVING totalSold < 5
        ORDER BY totalSold ASC, p.currentStock DESC
        LIMIT ?
      `, startDate, limit);

      return slowMovers.map(product => ({
        productId: product.productId,
        productName: product.productName,
        price: parseFloat(product.price),
        image: product.image,
        currentStock: parseInt(product.currentStock),
        totalSold: parseInt(product.totalSold || 0),
        numberOfSales: parseInt(product.numberOfSales || 0),
        daysInStock: days,
        recommendation: this.getSlowMoverRecommendation(product)
      }));
    } catch (error) {
      console.error('Get slow moving products error:', error);
      throw error;
    }
  }

  /**
   * Get recommendation for slow movers
   */
  getSlowMoverRecommendation(product) {
    const totalSold = parseInt(product.totalSold || 0);
    const stock = parseInt(product.currentStock);

    if (totalSold === 0) {
      return 'Consider promotion or discount';
    } else if (stock > 50 && totalSold < 3) {
      return 'High stock, very low sales - deep discount recommended';
    } else if (stock > 20) {
      return 'Reduce stock or offer bundle deals';
    } else {
      return 'Monitor closely';
    }
  }

  /**
   * Get low stock products
   */
  async getLowStockProducts() {
    try {
      const lowStock = await prisma.product.findMany({
        where: {
          isActive: true,
          trackInventory: true,
          OR: [
            { currentStock: { lte: prisma.raw('minStock') } },
            { currentStock: { lt: 10 } }
          ]
        },
        select: {
          id: true,
          name: true,
          sku: true,
          currentStock: true,
          minStock: true,
          reorderPoint: true,
          reorderQty: true,
          sellingPrice: true,
          image: true
        },
        orderBy: {
          currentStock: 'asc'
        }
      });

      return lowStock.map(product => ({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        currentStock: product.currentStock,
        minStock: product.minStock,
        reorderPoint: product.reorderPoint,
        reorderQty: product.reorderQty,
        price: parseFloat(product.sellingPrice),
        image: product.image,
        urgency: this.getStockUrgency(product)
      }));
    } catch (error) {
      console.error('Get low stock products error:', error);
      throw error;
    }
  }

  /**
   * Get stock urgency level
   */
  getStockUrgency(product) {
    if (product.currentStock === 0) return 'CRITICAL';
    if (product.currentStock <= 5) return 'HIGH';
    if (product.currentStock <= product.minStock) return 'MEDIUM';
    return 'LOW';
  }

  /**
   * Get sales by hour (peak hours analysis)
   */
  async getSalesByHour(days = 7) {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const salesByHour = await prisma.$queryRawUnsafe(`
        SELECT 
          HOUR(createdAt) as hour,
          COUNT(*) as salesCount,
          SUM(totalAmount) as revenue
        FROM sales
        WHERE createdAt >= ?
          AND paymentStatus = 'COMPLETED'
        GROUP BY HOUR(createdAt)
        ORDER BY hour
      `, startDate);

      return salesByHour.map(item => ({
        hour: parseInt(item.hour),
        salesCount: parseInt(item.salesCount),
        revenue: parseFloat(item.revenue)
      }));
    } catch (error) {
      console.error('Get sales by hour error:', error);
      throw error;
    }
  }

  /**
   * Get peak hours
   */
  async getPeakHours(days = 7) {
    try {
      const salesByHour = await this.getSalesByHour(days);
      
      if (salesByHour.length === 0) return '12pm-2pm'; // Default

      // Find top 3 hours
      const sorted = salesByHour.sort((a, b) => b.salesCount - a.salesCount);
      const topHours = sorted.slice(0, 3).map(s => s.hour);

      // Format as time range
      const min = Math.min(...topHours);
      const max = Math.max(...topHours);

      const formatHour = (h) => h === 0 ? '12am' : h === 12 ? '12pm' : h > 12 ? `${h-12}pm` : `${h}am`;
      
      return `${formatHour(min)}-${formatHour(max + 1)}`;
    } catch (error) {
      return '12pm-2pm';
    }
  }

  /**
   * Get sales trends
   */
  async getSalesTrends(days = 30) {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const dailySales = await prisma.$queryRawUnsafe(`
        SELECT 
          DATE(createdAt) as date,
          COUNT(*) as transactions,
          SUM(totalAmount) as revenue
        FROM sales
        WHERE createdAt >= ?
          AND paymentStatus = 'COMPLETED'
        GROUP BY DATE(createdAt)
        ORDER BY date
      `, startDate);

      return dailySales.map(item => ({
        date: item.date,
        transactions: parseInt(item.transactions),
        revenue: parseFloat(item.revenue)
      }));
    } catch (error) {
      console.error('Get sales trends error:', error);
      throw error;
    }
  }

  /**
   * Get revenue forecast for next N days
   */
  async getRevenueForecast(days = 7) {
    try {
      // Get last 30 days average
      const last30Days = await this.getSalesTrends(30);
      
      if (last30Days.length === 0) {
        return { forecastedRevenue: 0, confidence: 0, dailyAverage: 0 };
      }

      const totalRevenue = last30Days.reduce((sum, day) => sum + day.revenue, 0);
      const dailyAverage = totalRevenue / last30Days.length;
      const forecastedRevenue = dailyAverage * days;

      // Calculate confidence based on data consistency
      const revenues = last30Days.map(d => d.revenue);
      const stdDev = this.calculateStdDev(revenues);
      const coefficient = stdDev / dailyAverage;
      const confidence = Math.max(50, Math.min(95, 100 - (coefficient * 100)));

      return {
        forecastedRevenue: forecastedRevenue,
        dailyAverage: dailyAverage,
        confidence: Math.round(confidence),
        days: days
      };
    } catch (error) {
      console.error('Get revenue forecast error:', error);
      throw error;
    }
  }

  /**
   * Calculate standard deviation
   */
  calculateStdDev(values) {
    const avg = values.reduce((sum, val) => sum + val, 0) / values.length;
    const squareDiffs = values.map(val => Math.pow(val - avg, 2));
    const avgSquareDiff = squareDiffs.reduce((sum, val) => sum + val, 0) / values.length;
    return Math.sqrt(avgSquareDiff);
  }
}

module.exports = new AnalyticsService();