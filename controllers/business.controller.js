const businessService = require('../services/business.service');
const { successResponse, errorResponse } = require('../utils/response');

class BusinessController {
  /**
   * Get business configuration
   * GET /api/v1/business
   */
  async getBusinessConfig(req, res) {
    try {
      const businessConfig = await businessService.getBusinessConfig();
      
      return successResponse(res, 200, 'Business configuration retrieved successfully', { 
        businessConfig 
      });
    } catch (error) {
      console.error('Get business config error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Update business configuration
   * PUT /api/v1/business
   */
  async updateBusinessConfig(req, res) {
    try {
      const businessConfig = await businessService.updateBusinessConfig(req.body);
      
      return successResponse(res, 200, 'Business configuration updated successfully', { 
        businessConfig 
      });
    } catch (error) {
      console.error('Update business config error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get business types
   * GET /api/v1/business/types
   */
  getBusinessTypes(req, res) {
    try {
      const businessTypes = businessService.getBusinessTypes();
      
      return successResponse(res, 200, 'Business types retrieved successfully', { 
        businessTypes 
      });
    } catch (error) {
      console.error('Get business types error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get supported currencies
   * GET /api/v1/business/currencies
   */
  getSupportedCurrencies(req, res) {
    try {
      const currencies = businessService.getSupportedCurrencies();
      
      return successResponse(res, 200, 'Currencies retrieved successfully', { 
        currencies 
      });
    } catch (error) {
      console.error('Get currencies error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get supported timezones
   * GET /api/v1/business/timezones
   */
  getSupportedTimezones(req, res) {
    try {
      const timezones = businessService.getSupportedTimezones();
      
      return successResponse(res, 200, 'Timezones retrieved successfully', { 
        timezones 
      });
    } catch (error) {
      console.error('Get timezones error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get date formats
   * GET /api/v1/business/date-formats
   */
  getDateFormats(req, res) {
    try {
      const dateFormats = businessService.getDateFormats();
      
      return successResponse(res, 200, 'Date formats retrieved successfully', { 
        dateFormats 
      });
    } catch (error) {
      console.error('Get date formats error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get time formats
   * GET /api/v1/business/time-formats
   */
  getTimeFormats(req, res) {
    try {
      const timeFormats = businessService.getTimeFormats();
      
      return successResponse(res, 200, 'Time formats retrieved successfully', { 
        timeFormats 
      });
    } catch (error) {
      console.error('Get time formats error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Reset business configuration to defaults
   * POST /api/v1/business/reset
   */
  async resetBusinessConfig(req, res) {
    try {
      const businessConfig = await businessService.resetBusinessConfig();
      
      return successResponse(res, 200, 'Business configuration reset to defaults', { 
        businessConfig 
      });
    } catch (error) {
      console.error('Reset business config error:', error);
      return errorResponse(res, 500, error.message);
    }
  }
}

module.exports = new BusinessController();