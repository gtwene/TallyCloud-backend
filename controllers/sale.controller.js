const saleService = require('../services/sale.service');
const { successResponse, errorResponse } = require('../utils/response');

class SaleController {
  /**
   * Process a new sale
   * POST /api/v1/sales
   */
  async processSale(req, res) {
    try {
      const sale = await saleService.processSale(req.body, req.user.id);
      
      return successResponse(res, 201, 'Sale processed successfully', { sale });
    } catch (error) {
      console.error('Process sale error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get all sales
   * GET /api/v1/sales
   */
  async getAllSales(req, res) {
    try {
      const { page, limit, startDate, endDate, cashierId, paymentStatus, search } = req.query;
      
      const result = await saleService.getAllSales({
        page,
        limit,
        startDate,
        endDate,
        cashierId,
        paymentStatus,
        search
      });
      
      return successResponse(res, 200, 'Sales retrieved successfully', result);
    } catch (error) {
      console.error('Get sales error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get sale by ID
   * GET /api/v1/sales/:id
   */
  async getSaleById(req, res) {
    try {
      const sale = await saleService.getSaleById(req.params.id);
      
      return successResponse(res, 200, 'Sale retrieved successfully', { sale });
    } catch (error) {
      console.error('Get sale error:', error);
      return errorResponse(res, 404, error.message);
    }
  }

  /**
   * Get sales summary
   * GET /api/v1/sales/summary/stats
   */
  async getSalesSummary(req, res) {
    try {
      const { startDate, endDate, cashierId } = req.query;
      
      const summary = await saleService.getSalesSummary({
        startDate,
        endDate,
        cashierId
      });
      
      return successResponse(res, 200, 'Sales summary retrieved successfully', { summary });
    } catch (error) {
      console.error('Get sales summary error:', error);
      return errorResponse(res, 500, error.message);
    }
  }
}

module.exports = new SaleController();