const inventoryService = require('../services/inventory.service');
const { successResponse, errorResponse } = require('../utils/response');

class InventoryController {
  /**
   * Adjust product stock
   * POST /api/v1/inventory/adjust
   */
  async adjustStock(req, res) {
    try {
      const result = await inventoryService.adjustStock(req.body, req.user.id);
      
      return successResponse(res, 200, 'Stock adjusted successfully', result);
    } catch (error) {
      console.error('Adjust stock error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get inventory logs
   * GET /api/v1/inventory/logs
   */
  async getInventoryLogs(req, res) {
    try {
      const { page, limit, productId, actionType, userId, startDate, endDate } = req.query;
      
      const result = await inventoryService.getInventoryLogs({
        page,
        limit,
        productId,
        actionType,
        userId,
        startDate,
        endDate
      });
      
      return successResponse(res, 200, 'Inventory logs retrieved successfully', result);
    } catch (error) {
      console.error('Get inventory logs error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get inventory summary
   * GET /api/v1/inventory/summary
   */
  async getInventorySummary(req, res) {
    try {
      const summary = await inventoryService.getInventorySummary();
      
      return successResponse(res, 200, 'Inventory summary retrieved successfully', { summary });
    } catch (error) {
      console.error('Get inventory summary error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get products needing reorder
   * GET /api/v1/inventory/reorder
   */
  async getProductsNeedingReorder(req, res) {
    try {
      const products = await inventoryService.getProductsNeedingReorder();
      
      return successResponse(res, 200, 'Products needing reorder retrieved successfully', { products });
    } catch (error) {
      console.error('Get reorder products error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get stock movement report
   * GET /api/v1/inventory/movement
   */
  async getStockMovementReport(req, res) {
    try {
      const { startDate, endDate, productId } = req.query;
      
      const report = await inventoryService.getStockMovementReport({
        startDate,
        endDate,
        productId
      });
      
      return successResponse(res, 200, 'Stock movement report retrieved successfully', { report });
    } catch (error) {
      console.error('Get stock movement report error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Bulk stock-in from invoice extraction
   * POST /api/v1/inventory/bulk-stock-in
   */
  async bulkStockIn(req, res) {
    try {
      const { items } = req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return errorResponse(res, 400, 'Items array is required');
      }

      const result = await inventoryService.bulkStockInFromInvoice(items, req.user.id);

      return successResponse(res, 200, 'Stock updated successfully', result);
    } catch (error) {
      console.error('Bulk stock-in error:', error);
      return errorResponse(res, 500, error.message);
    }
  }
}

module.exports = new InventoryController();