const express = require('express');
const router = express.Router();
const recommendationController = require('../controllers/recommendation.controller');
const { authenticate } = require('../middlewares/auth');;

/**
 * Recommendation Routes
 * All routes require authentication
 */

// Get recommendations based on cart items
router.post('/cart', authenticate, recommendationController.getCartRecommendations);

// Get top recommended products
router.get('/top', authenticate, recommendationController.getTopRecommendations);

// Get frequently bought together for a specific product
router.get('/product/:productId/bought-together', authenticate, recommendationController.getFrequentlyBoughtTogether);

module.exports = router;