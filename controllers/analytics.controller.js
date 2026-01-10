const analyticsService = require('../services/analytics.service');
const { successResponse, errorResponse } = require('../utils/response');

/**
 * Analytics Controller
 * Handles sales analytics and predictions
 */
class AnalyticsController {
  /**
   * Get sales overview
   * GET /api/v1/analytics/overview
   */
  async getOverview(req, res) {
    try {
      const { startDate, endDate } = req.query;
      
      const overview = await analyticsService.getSalesOverview({
        startDate,
        endDate
      });
      
      return successResponse(res, 200, 'Overview retrieved successfully', { overview });
    } catch (error) {
      console.error('Get overview error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get today's forecast
   * GET /api/v1/analytics/forecast/today
   */
  async getTodayForecast(req, res) {
    try {
      const forecast = await analyticsService.getTodayForecast();
      
      return successResponse(res, 200, 'Forecast retrieved successfully', { forecast });
    } catch (error) {
      console.error('Get forecast error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get top selling products
   * GET /api/v1/analytics/top-products
   */
  async getTopProducts(req, res) {
    try {
      const { limit = 10, days = 30 } = req.query;
      
      const products = await analyticsService.getTopSellingProducts(
        parseInt(limit),
        parseInt(days)
      );
      
      return successResponse(res, 200, 'Top products retrieved successfully', { products });
    } catch (error) {
      console.error('Get top products error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get slow moving products
   * GET /api/v1/analytics/slow-movers
   */
  async getSlowMovers(req, res) {
    try {
      const { limit = 10, days = 30 } = req.query;
      
      const products = await analyticsService.getSlowMovingProducts(
        parseInt(limit),
        parseInt(days)
      );
      
      return successResponse(res, 200, 'Slow movers retrieved successfully', { products });
    } catch (error) {
      console.error('Get slow movers error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get low stock alerts
   * GET /api/v1/analytics/low-stock
   */
  async getLowStockAlerts(req, res) {
    try {
      const products = await analyticsService.getLowStockProducts();
      
      return successResponse(res, 200, 'Low stock alerts retrieved successfully', { products });
    } catch (error) {
      console.error('Get low stock error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get sales by hour (peak hours analysis)
   * GET /api/v1/analytics/sales-by-hour
   */
  async getSalesByHour(req, res) {
    try {
      const { days = 7 } = req.query;
      
      const data = await analyticsService.getSalesByHour(parseInt(days));
      
      return successResponse(res, 200, 'Sales by hour retrieved successfully', { data });
    } catch (error) {
      console.error('Get sales by hour error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get sales trends
   * GET /api/v1/analytics/trends
   */
  async getSalesTrends(req, res) {
    try {
      const { days = 30 } = req.query;
      
      const trends = await analyticsService.getSalesTrends(parseInt(days));
      
      return successResponse(res, 200, 'Sales trends retrieved successfully', { trends });
    } catch (error) {
      console.error('Get sales trends error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get revenue forecast
   * GET /api/v1/analytics/forecast/revenue
   */
  async getRevenueForecast(req, res) {
    try {
      const { days = 7 } = req.query;
      
      const forecast = await analyticsService.getRevenueForecast(parseInt(days));
      
      return successResponse(res, 200, 'Revenue forecast retrieved successfully', { forecast });
    } catch (error) {
      console.error('Get revenue forecast error:', error);
      return errorResponse(res, 500, error.message);
    }
  }
}

module.exports = new AnalyticsController();