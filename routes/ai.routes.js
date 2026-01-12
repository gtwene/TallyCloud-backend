const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');
const { authenticate } = require('../middlewares/auth');

// All routes require authentication
router.use(authenticate);

/**
 * @route   POST /api/v1/ai/chat
 * @desc    Chat with AI assistant about business data
 * @access  Private (authenticated users)
 */
router.post('/chat', aiController.chat);

module.exports = router;