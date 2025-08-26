import { Router } from 'express';
import { UserController } from '../controllers/UserController';
import { HttpHandler } from '../socket/socketHandler';

const router = Router();
const httpHandler = new HttpHandler();

// Health check
router.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// User routes
router.get('/users', UserController.getAllUsers);
router.get('/users/online', UserController.getOnlineUsers);
router.post('/users', UserController.createUser);
router.post('/claude/configure', async (req, res) => {
  await httpHandler.configureClaudeApi(req, res);
});

// Debug endpoint to test Claude API
router.get('/claude/test', async (req, res) => {
  try {
    const { ClaudeAPIService } = require('../services/ClaudeAPIService');
    const claudeService = ClaudeAPIService.getInstance();

    console.log('🧪 Testing Claude API connection via debug endpoint...');

    const isWorking = await claudeService.testConnection();

    if (isWorking) {
      res.json({
        success: true,
        message: 'Claude API is working correctly',
        status: 'connected'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Claude API connection failed',
        status: 'failed'
      });
    }
  } catch (error) {
    console.error('❌ Claude API test endpoint error:', error);
    res.status(500).json({
      success: false,
      message: 'Error testing Claude API',
      error: error.message,
      status: 'error'
    });
  }
});

// Design data processing endpoint (replaces socket 'design_data' event)
router.post('/design/process', async (req, res) => {
  await httpHandler.processDesignData(req, res);
});

// Figma information processing endpoint (replaces socket 'figma:information' event)
router.post('/figma/process', async (req, res) => {
  await httpHandler.processFigmaInformation(req, res);
});

// Status endpoint
router.get('/status', async (req, res) => {
  await httpHandler.getStatus(req, res);
});
export default router;
