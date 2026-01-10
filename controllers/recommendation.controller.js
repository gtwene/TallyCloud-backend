const recommendationService = require('../services/recommendation.service');
const { successResponse, errorResponse } = require('../utils/response');

/**
 * Recommendation Controller
 * Handles product recommendations based on cart items
 */
class RecommendationController {
  /**
   * Get product recommendations based on current cart
   * POST /api/v1/recommendations/cart
   * 
   * Body: {
   *   cartItems: [
   *     { productId: 1, quantity: 2 },
   *     { productId: 3, quantity: 1 }
   *   ]
   * }
   */
  async getCartRecommendations(req, res) {
    try {
      const { cartItems } = req.body;

      // Validate
      if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
        return errorResponse(res, 400, 'Cart items are required');
      }

      // Get recommendations
      const recommendations = await recommendationService.getRecommendationsForCart(cartItems);
      
      return successResponse(res, 200, 'Recommendations retrieved successfully', { 
        recommendations 
      });
    } catch (error) {
      console.error('Get cart recommendations error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get top recommended products (general)
   * GET /api/v1/recommendations/top
   */
  async getTopRecommendations(req, res) {
    try {
      const { limit = 5 } = req.query;
      
      const recommendations = await recommendationService.getTopRecommendedProducts(parseInt(limit));
      
      return successResponse(res, 200, 'Top recommendations retrieved successfully', { 
        recommendations 
      });
    } catch (error) {
      console.error('Get top recommendations error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get frequently bought together products
   * GET /api/v1/recommendations/product/:productId/bought-together
   */
  async getFrequentlyBoughtTogether(req, res) {
    try {
      const { productId } = req.params;
      const { limit = 5 } = req.query;
      
      const recommendations = await recommendationService.getFrequentlyBoughtTogether(
        parseInt(productId), 
        parseInt(limit)
      );
      
      return successResponse(res, 200, 'Frequently bought together retrieved successfully', { 
        recommendations 
      });
    } catch (error) {
      console.error('Get frequently bought together error:', error);
      return errorResponse(res, 500, error.message);
    }
  }
}

module.exports = new RecommendationController();