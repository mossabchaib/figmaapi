import { Router } from 'express';
import { UserController } from '../controllers/UserController';

const router = Router();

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

export default router;