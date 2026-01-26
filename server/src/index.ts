import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { errorHandler } from './middleware/errorHandler.js';
import membersRouter from './routes/members.js';
import checkInsRouter from './routes/checkIns.js';
import dashboardRouter from './routes/dashboard.js';
import membershipPlansRouter from './routes/membershipPlans.js';
import statisticsRouter from './routes/statistics.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Default gym ID for single-gym mode
const DEFAULT_GYM_ID = process.env.DEFAULT_GYM_ID || 'default-gym';

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());

// Inject default gym context for all API routes (no auth needed)
app.use('/api', (req, res, next) => {
  req.context = {
    gymId: DEFAULT_GYM_ID,
    userId: 'admin',
    role: 'owner' as const,
  };
  next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// API Routes
app.use('/api/members', membersRouter);
app.use('/api/check-ins', checkInsRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/membership-plans', membershipPlansRouter);
app.use('/api/statistics', statisticsRouter);

// 404 handler for unknown API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
  });
});

// Global error handler
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║           Gym Management API Server                        ║
╠════════════════════════════════════════════════════════════╣
║  🚀 Server running on http://localhost:${PORT}               ║
║  📋 API endpoints available at /api/*                      ║
║  🔧 Environment: ${(process.env.NODE_ENV || 'development').padEnd(38)}║
╚════════════════════════════════════════════════════════════╝
  `);
});

export default app;
