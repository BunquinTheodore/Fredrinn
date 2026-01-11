import { VercelRequest, VercelResponse } from '@vercel/node';
import { withAuth } from './_middleware.js';

async function handler(req: VercelRequest, res: VercelResponse) {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'production',
  });
}

export default withAuth(handler);