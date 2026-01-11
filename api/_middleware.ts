import { VercelRequest, VercelResponse } from '@vercel/node';
import cors from 'cors';
import { authMiddleware } from '../server/src/middleware/auth.js';
import { errorHandler } from '../server/src/middleware/errorHandler.js';

// Fix module resolution for serverless environment
const path = require('path');
const moduleRoot = path.join(process.cwd(), 'server', 'src');
require('module-alias').addAliases({
  '@': moduleRoot,
});

// CORS configuration
const corsOptions = {
  origin: process.env.CLIENT_URL || ['http://localhost:5173', 'https://fredrinn.vercel.app'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

// Helper function to run middleware
function runMiddleware(req: any, res: any, fn: any) {
  return new Promise((resolve, reject) => {
    fn(req, res, (result: any) => {
      if (result instanceof Error) {
        return reject(result);
      }
      return resolve(result);
    });
  });
}

// Helper function to handle API routes
export async function withAuth(handler: any) {
  return async (req: VercelRequest, res: VercelResponse) => {
    try {
      // Handle CORS
      await runMiddleware(req, res, cors(corsOptions));
      
      // Handle preflight requests
      if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
      }
      
      // Apply auth middleware (skip for health endpoint)
      if (req.url !== '/api/health') {
        await runMiddleware(req, res, authMiddleware);
      }
      
      // Call the actual handler
      await handler(req, res);
    } catch (error) {
      console.error('API Error:', error);
      errorHandler(error, req, res, () => {});
    }
  };
}