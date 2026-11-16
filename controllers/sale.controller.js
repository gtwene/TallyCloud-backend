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
      
      // Prepare filters
      const filters = {
        page,
        limit,
        startDate,
        endDate,
        paymentStatus,
        search
      };

      // DEBUG: Log user info
      console.log('🔍 GET SALES - User:', req.user.username, 'Role:', req.user.role.name, 'ID:', req.user.id);

      // If user is CASHIER, force filter to show only their sales
      if (req.user.role.name === 'CASHIER') {
        filters.cashierId = req.user.id;
        console.log('✅ CASHIER detected - Filtering by cashierId:', filters.cashierId);
      } else if (cashierId) {
        // For other roles, respect the cashierId filter if provided
        filters.cashierId = cashierId;
        console.log('✅ Non-CASHIER - Using provided cashierId:', cashierId);
      }

      console.log('📊 Final filters:', JSON.stringify(filters, null, 2));
      
      const result = await saleService.getAllSales(filters);

      console.log('📈 Sales found:', result.sales?.length || 0, 'Total:', result.pagination?.total || 0);
      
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
      
      // Prepare filters
      const filters = {
        startDate,
        endDate
      };

      // DEBUG: Log user info
      console.log('🔍 GET SUMMARY - User:', req.user.username, 'Role:', req.user.role.name, 'ID:', req.user.id);

      // If user is CASHIER, force filter to show only their sales
      if (req.user.role.name === 'CASHIER') {
        filters.cashierId = req.user.id;
        console.log('✅ CASHIER detected - Filtering summary by cashierId:', filters.cashierId);
      } else if (cashierId) {
        // For other roles, respect the cashierId filter if provided
        filters.cashierId = cashierId;
        console.log('✅ Non-CASHIER - Using provided cashierId:', cashierId);
      }

      console.log('📊 Summary filters:', JSON.stringify(filters, null, 2));
      
      const summary = await saleService.getSalesSummary(filters);

      console.log('📈 Summary result:', JSON.stringify(summary, null, 2));
      
      return successResponse(res, 200, 'Sales summary retrieved successfully', { summary });
    } catch (error) {
      console.error('Get sales summary error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get outstanding customer debts & tab ledger
   * GET /api/v1/sales/debts/summary
   */
  async getDebtsSummary(req, res) {
    try {
      const { search, page, limit } = req.query;
      const result = await saleService.getDebtsSummary({ search, page, limit });
      return successResponse(res, 200, 'Customer debts retrieved successfully', result);
    } catch (error) {
      console.error('Get customer debts error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Record a debt repayment on an outstanding sale
   * POST /api/v1/sales/:id/payments
   */
  async recordDebtPayment(req, res) {
    try {
      const { id } = req.params;
      const updatedSale = await saleService.recordDebtPayment(id, req.body);
      return successResponse(res, 200, 'Debt repayment recorded successfully', { sale: updatedSale });
    } catch (error) {
      console.error('Record debt payment error:', error);
      return errorResponse(res, 400, error.message);
    }
  }
}

module.exports = new SaleController();