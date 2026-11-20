const businessService = require('../services/business.service');
const notificationService = require('../services/notification.service');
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
   * Get subscription usage and available plans for active company
   * GET /api/v1/business/subscription
   */
  async getSubscriptionUsage(req, res) {
    try {
      const subscription = await businessService.getSubscriptionUsage();
      return successResponse(res, 200, 'Subscription usage retrieved successfully', subscription);
    } catch (error) {
      console.error('Get subscription usage error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Platform Owner (SUPER_ADMIN): Get all registered companies
   * GET /api/v1/business/all
   */
  async getAllBusinesses(req, res) {
    try {
      const result = await businessService.getAllBusinesses();
      return successResponse(res, 200, 'All businesses retrieved successfully', result);
    } catch (error) {
      console.error('Get all businesses error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Platform Owner (SUPER_ADMIN): Update company plan/status
   * PATCH /api/v1/business/:id/plan
   */
  async updateBusinessPlan(req, res) {
    try {
      const business = await businessService.updateBusinessPlan(req.params.id, req.body);
      return successResponse(res, 200, 'Company plan updated successfully', {
        business
      });
    } catch (error) {
      console.error('Update business plan error:', error);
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

  /**
   * Get active SMS/Email notification provider status
   * GET /api/v1/business/notifications/status
   */
  getNotificationStatus(req, res) {
    try {
      const status = notificationService.getProviderStatus();
      return successResponse(res, 200, 'Notification provider status retrieved', status);
    } catch (error) {
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Send a test SMS and/or Email to verify configuration
   * POST /api/v1/business/notifications/test
   */
  async sendTestNotification(req, res) {
    try {
      const { phone, email } = req.body;
      const results = {};

      if (phone) {
        results.sms = await notificationService.sendSms(
          phone,
          'TallyCloud Test Alert: Your automated SMS notifications are working!'
        );
      }

      if (email) {
        results.email = await notificationService.sendEmail({
          to: email,
          subject: 'TallyCloud Test Email Notification',
          text: 'Your automated TallyCloud email alerts and receipts are working!',
          html: notificationService.wrapHtmlEmail(
            'Test Email Successful',
            '<p>Your automated TallyCloud <strong>Email Receipts</strong> and <strong>Admin Alerts</strong> are connected and working properly.</p>'
          ),
        });
      }

      return successResponse(res, 200, 'Test notification processed', results);
    } catch (error) {
      console.error('Send test notification error:', error);
      return errorResponse(res, 500, error.message);
    }
  }
}

module.exports = new BusinessController();
