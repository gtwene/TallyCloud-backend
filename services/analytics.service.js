const prisma = require('../config/database');

/**
 * Analytics Service
 * Tenant-scoped, PostgreSQL-compatible analytics & statistical predictions
 */
class AnalyticsService {
  /**
   * Get sales overview
   */
  async getSalesOverview({ startDate, endDate }) {
    try {
      const start = startDate ? new Date(startDate) : new Date(new Date().setHours(0, 0, 0, 0));
      const end = endDate ? new Date(endDate) : new Date(new Date().setHours(23, 59, 59, 999));

      const sales = await prisma.sale.findMany({
        where: {
          createdAt: { gte: start, lte: end },
          paymentStatus: 'COMPLETED'
        },
        select: {
          totalAmount: true,
          saleItems: {
            select: { quantity: true }
          }
        }
      });

      const totalSales = sales.length;
      const totalRevenue = sales.reduce((sum, s) => sum + parseFloat(s.totalAmount || 0), 0);
      const totalItems = sales.reduce(
        (sum, s) => sum + s.saleItems.reduce((isum, i) => isum + (i.quantity || 0), 0),
        0
      );
      const avgSaleValue = totalSales > 0 ? totalRevenue / totalSales : 0;

      return {
        totalSales,
        totalRevenue,
        totalItems,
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
      const currentHour = today.getHours();

      const forecasts = [];
      for (let i = 1; i <= 4; i++) {
        const pastDate = new Date(today);
        pastDate.setDate(pastDate.getDate() - 7 * i);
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

      const avgRevenue = forecasts.reduce((sum, f) => sum + f.revenue, 0) / forecasts.length;
      const avgTransactions = Math.round(
        forecasts.reduce((sum, f) => sum + f.transactions, 0) / forecasts.length
      );

      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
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

      const hoursElapsed = Math.max(1, currentHour);
      const totalHours = 24;
      const progressPercentage = hoursElapsed / totalHours;

      let forecastedRevenue = avgRevenue;
      if (progressPercentage > 0 && currentRevenue > 0) {
        const currentPace = currentRevenue / progressPercentage;
        forecastedRevenue = (currentPace + avgRevenue) / 2;
      }

      return {
        forecastedRevenue,
        forecastedTransactions: avgTransactions,
        currentRevenue,
        currentTransactions,
        confidence: forecasts.length >= 3 ? 85 : 65,
        peakHours: await this.getPeakHours(7),
        progress: {
          percentage: forecastedRevenue > 0 ? Math.round((currentRevenue / forecastedRevenue) * 100) : 0,
          hoursElapsed,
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
      startDate.setDate(startDate.getDate() - Number(days));

      const sales = await prisma.sale.findMany({
        where: {
          createdAt: { gte: startDate },
          paymentStatus: 'COMPLETED'
        },
        select: {
          id: true,
          saleItems: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  sellingPrice: true,
                  image: true,
                  currentStock: true,
                  isActive: true
                }
              }
            }
          }
        }
      });

      const map = {};
      for (const sale of sales) {
        for (const item of sale.saleItems) {
          if (!item.product || !item.product.isActive) continue;
          if (!map[item.productId]) {
            map[item.productId] = {
              productId: item.product.id,
              productName: item.product.name,
              price: parseFloat(item.product.sellingPrice),
              image: item.product.image,
              currentStock: item.product.currentStock,
              totalSold: 0,
              totalRevenue: 0,
              saleIds: new Set()
            };
          }
          map[item.productId].totalSold += item.quantity;
          map[item.productId].totalRevenue += parseFloat(item.totalAmount || 0);
          map[item.productId].saleIds.add(sale.id);
        }
      }

      return Object.values(map)
        .sort((a, b) => b.totalSold - a.totalSold)
        .slice(0, Number(limit) || 10)
        .map((p) => ({
          productId: p.productId,
          productName: p.productName,
          price: p.price,
          image: p.image,
          currentStock: p.currentStock,
          totalSold: p.totalSold,
          totalRevenue: p.totalRevenue,
          numberOfSales: p.saleIds.size,
          averagePerSale: p.saleIds.size > 0 ? p.totalSold / p.saleIds.size : 0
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
      startDate.setDate(startDate.getDate() - Number(days));

      const products = await prisma.product.findMany({
        where: {
          isActive: true,
          trackInventory: true,
          currentStock: { gt: 0 }
        },
        include: {
          saleItems: {
            where: {
              createdAt: { gte: startDate }
            },
            select: {
              quantity: true,
              saleId: true
            }
          }
        }
      });

      const slowMovers = products
        .map((p) => {
          const totalSold = p.saleItems.reduce((sum, si) => sum + si.quantity, 0);
          const numberOfSales = new Set(p.saleItems.map((si) => si.saleId)).size;
          return {
            productId: p.id,
            productName: p.name,
            price: parseFloat(p.sellingPrice),
            image: p.image,
            currentStock: p.currentStock,
            totalSold,
            numberOfSales,
            daysInStock: Number(days),
            recommendation: this.getSlowMoverRecommendation({
              totalSold,
              currentStock: p.currentStock
            })
          };
        })
        .filter((p) => p.totalSold < 5)
        .sort((a, b) => a.totalSold - b.totalSold || b.currentStock - a.currentStock)
        .slice(0, Number(limit) || 10);

      return slowMovers;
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
      const products = await prisma.product.findMany({
        where: {
          isActive: true,
          trackInventory: true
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

      const lowStock = products.filter(
        (p) => p.currentStock <= p.minStock || p.currentStock < 10
      );

      return lowStock.map((product) => ({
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
      startDate.setDate(startDate.getDate() - Number(days));

      const sales = await prisma.sale.findMany({
        where: {
          createdAt: { gte: startDate },
          paymentStatus: 'COMPLETED'
        },
        select: {
          createdAt: true,
          totalAmount: true
        }
      });

      const hourBuckets = {};
      for (const sale of sales) {
        const hour = new Date(sale.createdAt).getHours();
        if (!hourBuckets[hour]) {
          hourBuckets[hour] = { hour, salesCount: 0, revenue: 0 };
        }
        hourBuckets[hour].salesCount += 1;
        hourBuckets[hour].revenue += parseFloat(sale.totalAmount || 0);
      }

      return Object.values(hourBuckets).sort((a, b) => a.hour - b.hour);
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
      if (salesByHour.length === 0) return '12pm-2pm';

      const sorted = [...salesByHour].sort((a, b) => b.salesCount - a.salesCount);
      const topHours = sorted.slice(0, 3).map((s) => s.hour);

      const min = Math.min(...topHours);
      const max = Math.max(...topHours);

      const formatHour = (h) =>
        h === 0 ? '12am' : h === 12 ? '12pm' : h > 12 ? `${h - 12}pm` : `${h}am`;

      return `${formatHour(min)}-${formatHour((max + 1) % 24)}`;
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
      startDate.setDate(startDate.getDate() - Number(days));

      const sales = await prisma.sale.findMany({
        where: {
          createdAt: { gte: startDate },
          paymentStatus: 'COMPLETED'
        },
        select: {
          createdAt: true,
          totalAmount: true
        },
        orderBy: { createdAt: 'asc' }
      });

      const dateMap = {};
      for (const sale of sales) {
        const dateKey = new Date(sale.createdAt).toISOString().split('T')[0];
        if (!dateMap[dateKey]) {
          dateMap[dateKey] = { date: dateKey, transactions: 0, revenue: 0 };
        }
        dateMap[dateKey].transactions += 1;
        dateMap[dateKey].revenue += parseFloat(sale.totalAmount || 0);
      }

      return Object.values(dateMap);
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
      const last30Days = await this.getSalesTrends(30);

      if (last30Days.length === 0) {
        return { forecastedRevenue: 0, confidence: 0, dailyAverage: 0 };
      }

      const totalRevenue = last30Days.reduce((sum, day) => sum + day.revenue, 0);
      const dailyAverage = totalRevenue / last30Days.length;
      const forecastedRevenue = dailyAverage * days;

      const revenues = last30Days.map((d) => d.revenue);
      const stdDev = this.calculateStdDev(revenues);
      const coefficient = dailyAverage > 0 ? stdDev / dailyAverage : 0;
      const confidence = Math.max(50, Math.min(95, 100 - coefficient * 100));

      return {
        forecastedRevenue,
        dailyAverage,
        confidence: Math.round(confidence),
        days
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
    const squareDiffs = values.map((val) => Math.pow(val - avg, 2));
    const avgSquareDiff = squareDiffs.reduce((sum, val) => sum + val, 0) / values.length;
    return Math.sqrt(avgSquareDiff);
  }
}

module.exports = new AnalyticsService();
