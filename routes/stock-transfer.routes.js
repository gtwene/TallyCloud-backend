const express = require('express');
const router = express.Router();
const stockTransferService = require('../services/stock-transfer.service');
const { authenticate, checkPermission } = require('../middlewares/auth');
const { checkPlanFeature } = require('../middlewares/planLimits');

// Get all transfers
router.get('/', authenticate, async (req, res) => {
  try {
    const result = await stockTransferService.getAllTransfers(req.query);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Get transfers error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get transfer by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const transfer = await stockTransferService.getTransferById(req.params.id);
    res.json({ success: true, data: { transfer } });
  } catch (error) {
    console.error('Get transfer error:', error);
    res.status(404).json({ success: false, message: error.message });
  }
});

// Create transfer
router.post(
  '/',
  authenticate,
  checkPermission('manage_inventory'),
  checkPlanFeature('stockTransfers', 'Multi-Branch Stock Transfers'),
  async (req, res) => {
  try {
    const transfer = await stockTransferService.createTransfer(req.body, req.user.id);
    res.status(201).json({ 
      success: true, 
      data: { transfer },
      message: 'Stock transfer created successfully'
    });
  } catch (error) {
    console.error('Create transfer error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
});

// Approve transfer
router.post('/:id/approve', authenticate, checkPermission('manage_inventory'), async (req, res) => {
  try {
    const transfer = await stockTransferService.approveTransfer(req.params.id, req.user.id);
    res.json({ 
      success: true, 
      data: { transfer },
      message: 'Transfer approved and stock deducted from source location'
    });
  } catch (error) {
    console.error('Approve transfer error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
});

// Complete transfer (receive at destination)
router.post('/:id/complete', authenticate, checkPermission('manage_inventory'), async (req, res) => {
  try {
    const transfer = await stockTransferService.completeTransfer(
      req.params.id, 
      req.user.id,
      req.body.receivedItems || []
    );
    res.json({ 
      success: true, 
      data: { transfer },
      message: 'Transfer completed and stock added to destination location'
    });
  } catch (error) {
    console.error('Complete transfer error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
});

// Cancel transfer
router.post('/:id/cancel', authenticate, checkPermission('manage_inventory'), async (req, res) => {
  try {
    const transfer = await stockTransferService.cancelTransfer(
      req.params.id,
      req.user.id,
      req.body.reason || 'No reason provided'
    );
    res.json({ 
      success: true, 
      data: { transfer },
      message: 'Transfer cancelled successfully'
    });
  } catch (error) {
    console.error('Cancel transfer error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
});

// Get transfer statistics
router.get('/stats/summary', authenticate, async (req, res) => {
  try {
    const stats = await stockTransferService.getTransferStats(
      req.query.locationId,
      req.query
    );
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Get transfer stats error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;