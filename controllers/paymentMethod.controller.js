const paymentMethodService = require('../services/paymentMethod.service');
const { successResponse, errorResponse } = require('../utils/response');

class PaymentMethodController {
  /**
   * Create new payment method
   * POST /api/v1/payment-methods
   */
  async createPaymentMethod(req, res) {
    try {
      const paymentMethod = await paymentMethodService.createPaymentMethod(req.body);
      
      return successResponse(res, 201, 'Payment method created successfully', { paymentMethod });
    } catch (error) {
      console.error('Create payment method error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get all payment methods
   * GET /api/v1/payment-methods
   */
  async getAllPaymentMethods(req, res) {
    try {
      const { includeInactive } = req.query;
      const paymentMethods = await paymentMethodService.getAllPaymentMethods(includeInactive === 'true');
      
      return successResponse(res, 200, 'Payment methods retrieved successfully', { paymentMethods });
    } catch (error) {
      console.error('Get payment methods error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get payment method by ID
   * GET /api/v1/payment-methods/:id
   */
  async getPaymentMethodById(req, res) {
    try {
      const paymentMethod = await paymentMethodService.getPaymentMethodById(req.params.id);
      
      return successResponse(res, 200, 'Payment method retrieved successfully', { paymentMethod });
    } catch (error) {
      console.error('Get payment method error:', error);
      return errorResponse(res, 404, error.message);
    }
  }

  /**
   * Update payment method
   * PUT /api/v1/payment-methods/:id
   */
  async updatePaymentMethod(req, res) {
    try {
      const paymentMethod = await paymentMethodService.updatePaymentMethod(req.params.id, req.body);
      
      return successResponse(res, 200, 'Payment method updated successfully', { paymentMethod });
    } catch (error) {
      console.error('Update payment method error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Delete payment method
   * DELETE /api/v1/payment-methods/:id
   */
  async deletePaymentMethod(req, res) {
    try {
      await paymentMethodService.deletePaymentMethod(req.params.id);
      
      return successResponse(res, 200, 'Payment method deleted successfully');
    } catch (error) {
      console.error('Delete payment method error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get payment method templates
   * GET /api/v1/payment-methods/templates/all
   */
  getPaymentMethodTemplates(req, res) {
    try {
      const templates = paymentMethodService.getPaymentMethodTemplates();
      
      return successResponse(res, 200, 'Payment method templates retrieved successfully', { templates });
    } catch (error) {
      console.error('Get payment method templates error:', error);
      return errorResponse(res, 500, error.message);
    }
  }
}

module.exports = new PaymentMethodController();