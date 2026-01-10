const invoiceService = require('../services/invoice.service');
const { successResponse, errorResponse } = require('../utils/response');

/**
 * Invoice Controller
 * Handles invoice photo extraction using AI
 */
class InvoiceController {
  /**
   * Extract data from invoice photo
   * POST /api/v1/invoices/extract
   * 
   * Body: {
   *   image: "base64_encoded_image_string"
   * }
   */
  async extractInvoice(req, res) {
    try {
      const { image } = req.body;

      if (!image) {
        return errorResponse(res, 400, 'Image is required');
      }

      // Extract invoice data using AI
      const extractedData = await invoiceService.extractInvoiceData(image);
      
      return successResponse(res, 200, 'Invoice extracted successfully', { 
        invoice: extractedData 
      });
    } catch (error) {
      console.error('Extract invoice error:', error);
      return errorResponse(res, 500, error.message || 'Failed to extract invoice');
    }
  }

  /**
   * Save extracted invoice to inventory
   * POST /api/v1/invoices/save
   * 
   * Body: {
   *   supplier: "Supplier Name",
   *   invoiceNumber: "INV-001",
   *   invoiceDate: "2026-01-09",
   *   items: [
   *     { 
   *       productName: "Coca Cola",
   *       quantity: 24,
   *       unitPrice: 2.50,
   *       totalPrice: 60.00
   *     }
   *   ]
   * }
   */
  async saveInvoice(req, res) {
    try {
      const { supplier, invoiceNumber, invoiceDate, items } = req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return errorResponse(res, 400, 'Items are required');
      }

      // Save invoice and update inventory
      const result = await invoiceService.saveInvoiceToInventory({
        supplier,
        invoiceNumber,
        invoiceDate,
        items,
        userId: req.user.id
      });
      
      return successResponse(res, 200, 'Invoice saved successfully', result);
    } catch (error) {
      console.error('Save invoice error:', error);
      return errorResponse(res, 500, error.message || 'Failed to save invoice');
    }
  }
}

module.exports = new InvoiceController();