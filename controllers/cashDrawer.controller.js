const cashDrawerService = require('../services/cashDrawer.service');
const { successResponse, errorResponse } = require('../utils/response');

class CashDrawerController {
  /**
   * Open cash drawer
   * POST /api/v1/cash-drawer/open
   */
  async openCashDrawer(req, res) {
    try {
      const drawerLog = await cashDrawerService.openCashDrawer(req.body, req.user.id);
      
      return successResponse(res, 200, 'Cash drawer opened successfully', { drawerLog });
    } catch (error) {
      console.error('Open cash drawer error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Close cash drawer
   * POST /api/v1/cash-drawer/close
   */
  async closeCashDrawer(req, res) {
    try {
      const drawerLog = await cashDrawerService.closeCashDrawer(req.body, req.user.id);
      
      return successResponse(res, 200, 'Cash drawer closed successfully', { drawerLog });
    } catch (error) {
      console.error('Close cash drawer error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Cash in/out operation
   * POST /api/v1/cash-drawer/cash-movement
   */
  async cashInOut(req, res) {
    try {
      const drawerLog = await cashDrawerService.cashInOut(req.body, req.user.id);
      
      const message = req.body.actionType === 'CASH_IN' 
        ? 'Cash added to drawer successfully' 
        : 'Cash removed from drawer successfully';
      
      return successResponse(res, 200, message, { drawerLog });
    } catch (error) {
      console.error('Cash in/out error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get cash drawer logs
   * GET /api/v1/cash-drawer/logs
   */
  async getCashDrawerLogs(req, res) {
    try {
      const { page, limit, userId, actionType, startDate, endDate } = req.query;
      
      const result = await cashDrawerService.getCashDrawerLogs({
        page,
        limit,
        userId,
        actionType,
        startDate,
        endDate
      });
      
      return successResponse(res, 200, 'Cash drawer logs retrieved successfully', result);
    } catch (error) {
      console.error('Get cash drawer logs error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get current shift summary
   * GET /api/v1/cash-drawer/shift-summary
   */
  async getCurrentShiftSummary(req, res) {
    try {
      const summary = await cashDrawerService.getCurrentShiftSummary(req.user.id);
      
      return successResponse(res, 200, 'Shift summary retrieved successfully', { summary });
    } catch (error) {
      console.error('Get shift summary error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get drawer status
   * GET /api/v1/cash-drawer/status
   */
  async getDrawerStatus(req, res) {
    try {
      const status = await cashDrawerService.getDrawerStatus(req.user.id);
      
      return successResponse(res, 200, status.message, { status });
    } catch (error) {
      console.error('Get drawer status error:', error);
      return errorResponse(res, 500, error.message);
    }
  }
}

module.exports = new CashDrawerController();