import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import { corsMiddleware } from './middleware/cors';
import routes from './routes'; // Import the actual routes file

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 3000;

// Middleware
app.use(corsMiddleware);
app.use(express.json({ limit: '50mb' })); // Increased limit for base64 images
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`📝 ${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api', routes); // All HTTP routes under /api prefix

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Figma Processing Server - HTTP API',
    version: '2.0.0',
    endpoints: {
      auth: {
        login: 'POST /api/auth/login'
      },
      claude: {
        configure: 'POST /api/claude/configure'
      },
      design: {
        process: 'POST /api/design/process'
      },
      figma: {
        process: 'POST /api/figma/process'
      },
      status: 'GET /api/status',
      health: 'GET /api/health'
    },
    timestamp: new Date().toISOString()
  });
});

// Global error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('❌ Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
    path: req.originalUrl
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 API endpoints available at http://localhost:${PORT}/api`);
  console.log(`📋 API documentation available at http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('🛑 SIGINT received, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Process terminated');
    process.exit(0);
  });
});

export default app;