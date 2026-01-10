const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Recommendation Service
 * Simple logic-based recommendations (we can upgrade to AI later)
 */
class RecommendationService {
  /**
   * Get recommendations based on current cart items
   * Logic: Find products that are frequently bought with items in cart
   */
  async getRecommendationsForCart(cartItems) {
    try {
      // Extract product IDs from cart
      const productIdsInCart = cartItems.map(item => item.productId);

      // Find sale items that contain any of these products
      const salesWithTheseProducts = await prisma.saleItem.findMany({
        where: {
          productId: {
            in: productIdsInCart
          }
        },
        select: {
          saleId: true
        },
        distinct: ['saleId']
      });

      const saleIds = salesWithTheseProducts.map(item => item.saleId);

      if (saleIds.length === 0) {
        return [];
      }

      // Create placeholders for the IN clause
      const salePlaceholders = saleIds.map(() => '?').join(',');
      const productPlaceholders = productIdsInCart.map(() => '?').join(',');

      // Find OTHER products in those sales (excluding what's already in cart)
      const otherProducts = await prisma.$queryRawUnsafe(`
        SELECT 
          si.productId,
          p.name as productName,
          p.sellingPrice as price,
          p.image,
          COUNT(DISTINCT si.saleId) as frequency,
          ROUND((COUNT(DISTINCT si.saleId) * 100.0 / ${saleIds.length}), 0) as confidence
        FROM sale_items si
        INNER JOIN products p ON si.productId = p.id
        WHERE si.saleId IN (${salePlaceholders})
          AND si.productId NOT IN (${productPlaceholders})
          AND p.isActive = 1
        GROUP BY si.productId, p.name, p.sellingPrice, p.image
        ORDER BY frequency DESC, confidence DESC
        LIMIT 5
      `, ...saleIds, ...productIdsInCart);

      // Format recommendations
      return otherProducts.map(product => ({
        productId: product.productId,
        productName: product.productName,
        price: parseFloat(product.price),
        image: product.image,
        confidence: parseInt(product.confidence),
        reason: `${product.confidence}% of customers who bought items in your cart also bought this`,
        frequency: parseInt(product.frequency)
      }));

    } catch (error) {
      console.error('Get cart recommendations error:', error);
      throw error;
    }
  }

  /**
   * Get top recommended products overall
   * Logic: Most frequently purchased products in last 30 days
   */
  async getTopRecommendedProducts(limit = 5) {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const topProducts = await prisma.$queryRawUnsafe(`
        SELECT 
          si.productId,
          p.name as productName,
          p.sellingPrice as price,
          p.image,
          COUNT(si.id) as totalSold,
          COUNT(DISTINCT s.id) as numberOfSales
        FROM sale_items si
        INNER JOIN products p ON si.productId = p.id
        INNER JOIN sales s ON si.saleId = s.id
        WHERE s.createdAt >= ?
          AND p.isActive = 1
        GROUP BY si.productId, p.name, p.sellingPrice, p.image
        ORDER BY totalSold DESC
        LIMIT ?
      `, thirtyDaysAgo, limit);

      return topProducts.map(product => ({
        productId: product.productId,
        productName: product.productName,
        price: parseFloat(product.price),
        image: product.image,
        totalSold: parseInt(product.totalSold),
        numberOfSales: parseInt(product.numberOfSales),
        reason: `Top seller - sold ${product.totalSold} times in last 30 days`
      }));

    } catch (error) {
      console.error('Get top recommendations error:', error);
      throw error;
    }
  }

  /**
   * Get products frequently bought together with a specific product
   * Logic: Find products that appear in same sales as this product
   */
  async getFrequentlyBoughtTogether(productId, limit = 5) {
    try {
      // Find all sales containing this product
      const salesWithThisProduct = await prisma.saleItem.findMany({
        where: { productId },
        select: {
          saleId: true
        },
        distinct: ['saleId']
      });

      const saleIds = salesWithThisProduct.map(item => item.saleId);

      if (saleIds.length === 0) {
        return [];
      }

      // Create placeholders for the IN clause
      const placeholders = saleIds.map(() => '?').join(',');

      // Find other products in those sales
      const frequentProducts = await prisma.$queryRawUnsafe(`
        SELECT 
          si.productId,
          p.name as productName,
          p.sellingPrice as price,
          p.image,
          COUNT(DISTINCT si.saleId) as frequency,
          ROUND((COUNT(DISTINCT si.saleId) * 100.0 / ${saleIds.length}), 0) as confidence
        FROM sale_items si
        INNER JOIN products p ON si.productId = p.id
        WHERE si.saleId IN (${placeholders})
          AND si.productId != ?
          AND p.isActive = 1
        GROUP BY si.productId, p.name, p.sellingPrice, p.image
        HAVING frequency >= 2
        ORDER BY frequency DESC, confidence DESC
        LIMIT ?
      `, ...saleIds, productId, limit);

      return frequentProducts.map(product => ({
        productId: product.productId,
        productName: product.productName,
        price: parseFloat(product.price),
        image: product.image,
        confidence: parseInt(product.confidence),
        frequency: parseInt(product.frequency),
        reason: `Frequently bought together - ${product.confidence}% of customers also bought this`
      }));

    } catch (error) {
      console.error('Get frequently bought together error:', error);
      throw error;
    }
  }
}

module.exports = new RecommendationService();