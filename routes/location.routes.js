const express = require('express');
const router = express.Router();
const locationService = require('../services/location.service');
const { authenticate, checkPermission } = require('../middlewares/auth');
const { checkLocationLimit } = require('../middlewares/planLimits');

// Get all locations
router.get('/', authenticate, async (req, res) => {
  try {
    const result = await locationService.getAllLocations(req.query);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Get locations error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get location by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const location = await locationService.getLocationById(req.params.id);
    res.json({ success: true, data: { location } });
  } catch (error) {
    console.error('Get location error:', error);
    res.status(404).json({ success: false, message: error.message });
  }
});

// Create location
router.post('/', authenticate, checkPermission('manage_business_config'), checkLocationLimit, async (req, res) => {
  try {
    const location = await locationService.createLocation(req.body);
    res.status(201).json({ success: true, data: { location }, message: 'Location created successfully' });
  } catch (error) {
    console.error('Create location error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
});

// Update location
router.put('/:id', authenticate, checkPermission('manage_business_config'), async (req, res) => {
  try {
    const location = await locationService.updateLocation(req.params.id, req.body);
    res.json({ success: true, data: { location }, message: 'Location updated successfully' });
  } catch (error) {
    console.error('Update location error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
});

// Delete location
router.delete('/:id', authenticate, checkPermission('manage_business_config'), async (req, res) => {
  try {
    await locationService.deleteLocation(req.params.id);
    res.json({ success: true, message: 'Location deleted successfully' });
  } catch (error) {
    console.error('Delete location error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
});

// Get stock for a location
router.get('/:id/stock', authenticate, async (req, res) => {
  try {
    const result = await locationService.getLocationStock(req.params.id, req.query);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Get location stock error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update stock at location
router.put('/:id/stock/:productId', authenticate, checkPermission('manage_inventory'), async (req, res) => {
  try {
    const { quantity, productVariantId, reason } = req.body;
    const stockRecord = await locationService.updateLocationStock(
      req.params.id,
      req.params.productId,
      quantity,
      {
        productVariantId,
        reason,
        userId: req.user.id
      }
    );
    res.json({ success: true, data: { stock: stockRecord }, message: 'Stock updated successfully' });
  } catch (error) {
    console.error('Update location stock error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
});

// Get low stock alerts
router.get('/:id/low-stock', authenticate, async (req, res) => {
  try {
    const lowStock = await locationService.getLowStockAlerts(req.params.id);
    res.json({ success: true, data: { lowStock } });
  } catch (error) {
    console.error('Get low stock alerts error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get consolidated stock across all locations
router.get('/stock/consolidated', authenticate, async (req, res) => {
  try {
    const result = await locationService.getConsolidatedStock(req.query);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Get consolidated stock error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;