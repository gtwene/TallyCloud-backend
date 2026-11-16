const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');
const { authenticate } = require('../middlewares/auth');
const { checkPlanFeature } = require('../middlewares/planLimits');

// All routes require authentication
router.use(authenticate);

/**
 * @route   POST /api/v1/ai/chat
 * @desc    Chat with AI assistant about business data
 * @access  Private (authenticated users on Starter/Pro/Enterprise plans)
 */
router.post('/chat', checkPlanFeature('aiAssistant', 'AI Business Assistant'), aiController.chat);

module.exports = router;