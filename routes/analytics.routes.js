const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analytics.controller');
const { authenticate } = require('../middlewares/auth.js');

/**
 * Analytics Routes
 * All routes require authentication
 */

// Get sales overview
router.get('/overview', authenticate, analyticsController.getOverview);

// Get today's forecast
router.get('/forecast/today', authenticate, analyticsController.getTodayForecast);

// Get revenue forecast
router.get('/forecast/revenue', authenticate, analyticsController.getRevenueForecast);

// Get top selling products
router.get('/top-products', authenticate, analyticsController.getTopProducts);

// Get slow moving products
router.get('/slow-movers', authenticate, analyticsController.getSlowMovers);

// Get low stock alerts
router.get('/low-stock', authenticate, analyticsController.getLowStockAlerts);

// Get sales by hour (peak hours)
router.get('/sales-by-hour', authenticate, analyticsController.getSalesByHour);

// Get sales trends
router.get('/trends', authenticate, analyticsController.getSalesTrends);

module.exports = router;