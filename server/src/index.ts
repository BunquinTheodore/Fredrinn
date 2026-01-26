import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { errorHandler } from './middleware/errorHandler.js';
import membersRouter from './routes/members.js';
import checkInsRouter from './routes/checkIns.js';
import dashboardRouter from './routes/dashboard.js';
import membershipPlansRouter from './routes/membershipPlans.js';
import statisticsRouter from './routes/statistics.js';

// Load environment variables
dotenv.config();

// ES Module dirname workaround
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const isDev = process.env.NODE_ENV !== 'production';

// Default gym ID for single-gym mode
const DEFAULT_GYM_ID = process.env.DEFAULT_GYM_ID || 'default-gym';

// Middleware
app.use(cors());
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

// Serve static frontend files in production
if (!isDev) {
  const clientDistPath = path.join(__dirname, '../../client/dist');
  app.use(express.static(clientDistPath));
  
  // Handle client-side routing - serve index.html for all non-API routes
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Global error handler
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  const portPadded = String(PORT).padEnd(4);
  console.log(`
╔════════════════════════════════════════════════════════════╗
║           Gym Management System                            ║
╠════════════════════════════════════════════════════════════╣
║  🚀 Server running on http://localhost:${portPadded}              ║
║  📋 API endpoints at /api/*                                ║
║  🔧 Mode: ${isDev ? 'Development (use Vite for frontend)    ' : 'Production (serving built frontend)'}║
╚════════════════════════════════════════════════════════════╝
  `);
});

export default app;
