import { Request, Response, NextFunction } from 'express';
import { RequestContext } from '../types/index.js';
import supabase from '../config/supabase.js';

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      context?: RequestContext;
    }
  }
}

/**
 * Middleware to extract and validate user context from request.
 * Verifies JWT token from Supabase Auth and gets user's gym_id.
 */
export async function authMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  
  // Try to get user from Authorization header
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    
    try {
      // Verify the token and get user
      const { data: { user }, error } = await supabase.auth.getUser(token);
      
      if (error || !user) {
        console.error('Auth error:', error);
        res.status(401).json({
          success: false,
          error: 'Unauthorized: Invalid token',
        });
        return;
      }
      
      // Get user's gym_id from users table
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('gym_id, role')
        .eq('id', user.id)
        .single();
      
      if (userError || !userData) {
        console.error('User lookup error:', userError);
        res.status(401).json({
          success: false,
          error: 'Unauthorized: User not found',
        });
        return;
      }
      
      req.context = {
        userId: user.id,
        gymId: userData.gym_id,
        role: userData.role || 'member',
      };
      
      return next();
    } catch (err) {
      console.error('Auth middleware error:', err);
      res.status(401).json({
        success: false,
        error: 'Unauthorized: Token verification failed',
      });
      return;
    }
  }
  
  // No auth header - check if in development mode with mock enabled
  if (process.env.NODE_ENV === 'development' && process.env.USE_MOCK_AUTH === 'true') {
    req.context = {
      userId: process.env.DEV_USER_ID || '22222222-2222-2222-2222-222222222222',
      gymId: process.env.DEV_GYM_ID || '11111111-1111-1111-1111-111111111111',
      role: 'owner',
    };
    return next();
  }
  
  res.status(401).json({
    success: false,
    error: 'Unauthorized: Missing authentication token',
  });
}

/**
 * Middleware to require owner role
 */
export function requireOwner(req: Request, res: Response, next: NextFunction): void {
  if (!req.context) {
    res.status(401).json({
      success: false,
      error: 'Unauthorized: No context',
    });
    return;
  }

  if (req.context.role !== 'owner') {
    res.status(403).json({
      success: false,
      error: 'Forbidden: Owner access required',
    });
    return;
  }

  next();
}
