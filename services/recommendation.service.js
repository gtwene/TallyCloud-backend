const prisma = require('../config/database');

/**
 * Recommendation Service
 * Tenant-scoped, PostgreSQL-compatible recommendations
 */
class RecommendationService {
  /**
   * Get recommendations based on current cart items
   * Logic: Find products that are frequently bought with items in cart
   */
  async getRecommendationsForCart(cartItems) {
    try {
      const productIdsInCart = (cartItems || []).map((item) => item.productId).filter(Boolean);
      if (productIdsInCart.length === 0) {
        return this.getTopRecommendedProducts(5);
      }

      // Find sales that belong to this business and contain any of these products
      const matchingSales = await prisma.sale.findMany({
        where: {
          saleItems: {
            some: {
              productId: { in: productIdsInCart }
            }
          }
        },
        select: {
          id: true,
          saleItems: {
            where: {
              productId: { notIn: productIdsInCart }
            },
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  sellingPrice: true,
                  image: true,
                  isActive: true
                }
              }
            }
          }
        },
        take: 100,
        orderBy: { createdAt: 'desc' }
      });

      if (matchingSales.length === 0) {
        return [];
      }

      const frequencyMap = {};
      for (const sale of matchingSales) {
        const seenInSale = new Set();
        for (const item of sale.saleItems) {
          if (!item.product || !item.product.isActive) continue;
          if (seenInSale.has(item.productId)) continue;
          seenInSale.add(item.productId);

          if (!frequencyMap[item.productId]) {
            frequencyMap[item.productId] = {
              productId: item.product.id,
              productName: item.product.name,
              price: parseFloat(item.product.sellingPrice),
              image: item.product.image,
              frequency: 0
            };
          }
          frequencyMap[item.productId].frequency += 1;
        }
      }

      const totalSales = matchingSales.length;
      return Object.values(frequencyMap)
        .sort((a, b) => b.frequency - a.frequency)
        .slice(0, 5)
        .map((product) => {
          const confidence = Math.round((product.frequency * 100) / totalSales);
          return {
            ...product,
            confidence,
            reason: `${confidence}% of customers who bought items in your cart also bought this`
          };
        });
    } catch (error) {
      console.error('Get cart recommendations error:', error);
      return [];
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

      const recentSales = await prisma.sale.findMany({
        where: {
          createdAt: { gte: thirtyDaysAgo },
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
                  isActive: true
                }
              }
            }
          }
        }
      });

      const stats = {};
      for (const sale of recentSales) {
        for (const item of sale.saleItems) {
          if (!item.product || !item.product.isActive) continue;
          if (!stats[item.productId]) {
            stats[item.productId] = {
              productId: item.product.id,
              productName: item.product.name,
              price: parseFloat(item.product.sellingPrice),
              image: item.product.image,
              totalSold: 0,
              saleIds: new Set()
            };
          }
          stats[item.productId].totalSold += item.quantity;
          stats[item.productId].saleIds.add(sale.id);
        }
      }

      return Object.values(stats)
        .sort((a, b) => b.totalSold - a.totalSold)
        .slice(0, Number(limit) || 5)
        .map((p) => ({
          productId: p.productId,
          productName: p.productName,
          price: p.price,
          image: p.image,
          totalSold: p.totalSold,
          numberOfSales: p.saleIds.size,
          reason: `Top seller - sold ${p.totalSold} times in last 30 days`
        }));
    } catch (error) {
      console.error('Get top recommendations error:', error);
      return [];
    }
  }

  /**
   * Get products frequently bought together with a specific product
   */
  async getFrequentlyBoughtTogether(productId, limit = 5) {
    return this.getRecommendationsForCart([{ productId }]);
  }
}

module.exports = new RecommendationService();
