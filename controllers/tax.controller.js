const taxService = require('../services/tax.service');
const { successResponse, errorResponse } = require('../utils/response');

class TaxController {
  /**
   * Create new tax rule
   * POST /api/v1/tax-rules
   */
  async createTaxRule(req, res) {
    try {
      const taxRule = await taxService.createTaxRule(req.body);
      
      return successResponse(res, 201, 'Tax rule created successfully', { taxRule });
    } catch (error) {
      console.error('Create tax rule error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get all tax rules
   * GET /api/v1/tax-rules
   */
  async getAllTaxRules(req, res) {
    try {
      const { includeInactive } = req.query;
      const taxRules = await taxService.getAllTaxRules(includeInactive === 'true');
      
      return successResponse(res, 200, 'Tax rules retrieved successfully', { taxRules });
    } catch (error) {
      console.error('Get tax rules error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Get tax rule by ID
   * GET /api/v1/tax-rules/:id
   */
  async getTaxRuleById(req, res) {
    try {
      const taxRule = await taxService.getTaxRuleById(req.params.id);
      
      return successResponse(res, 200, 'Tax rule retrieved successfully', { taxRule });
    } catch (error) {
      console.error('Get tax rule error:', error);
      return errorResponse(res, 404, error.message);
    }
  }

  /**
   * Update tax rule
   * PUT /api/v1/tax-rules/:id
   */
  async updateTaxRule(req, res) {
    try {
      const taxRule = await taxService.updateTaxRule(req.params.id, req.body);
      
      return successResponse(res, 200, 'Tax rule updated successfully', { taxRule });
    } catch (error) {
      console.error('Update tax rule error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Delete tax rule
   * DELETE /api/v1/tax-rules/:id
   */
  async deleteTaxRule(req, res) {
    try {
      await taxService.deleteTaxRule(req.params.id);
      
      return successResponse(res, 200, 'Tax rule deleted successfully');
    } catch (error) {
      console.error('Delete tax rule error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Assign tax rule to products
   * POST /api/v1/tax-rules/:id/assign
   */
  async assignTaxToProducts(req, res) {
    try {
      const result = await taxService.assignTaxToProducts(req.params.id, req.body.productIds);
      
      return successResponse(res, 200, result.message, result);
    } catch (error) {
      console.error('Assign tax to products error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Remove tax rule from products
   * POST /api/v1/tax-rules/:id/remove
   */
  async removeTaxFromProducts(req, res) {
    try {
      const result = await taxService.removeTaxFromProducts(req.params.id, req.body.productIds);
      
      return successResponse(res, 200, result.message, result);
    } catch (error) {
      console.error('Remove tax from products error:', error);
      return errorResponse(res, 400, error.message);
    }
  }

  /**
   * Get tax types
   * GET /api/v1/tax-rules/types/available
   */
  getTaxTypes(req, res) {
    try {
      const taxTypes = taxService.getTaxTypes();
      
      return successResponse(res, 200, 'Tax types retrieved successfully', { taxTypes });
    } catch (error) {
      console.error('Get tax types error:', error);
      return errorResponse(res, 500, error.message);
    }
  }

  /**
   * Calculate tax for a product
   * POST /api/v1/tax-rules/calculate
   */
  async calculateProductTax(req, res) {
    try {
      const { productId, amount } = req.body;
      
      if (!productId || !amount) {
        return errorResponse(res, 400, 'Product ID and amount are required');
      }

      const result = await taxService.calculateProductTax(productId, parseFloat(amount));
      
      return successResponse(res, 200, 'Tax calculated successfully', result);
    } catch (error) {
      console.error('Calculate tax error:', error);
      return errorResponse(res, 400, error.message);
    }
  }
}

module.exports = new TaxController();