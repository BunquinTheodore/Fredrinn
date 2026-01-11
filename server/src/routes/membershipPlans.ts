import { Router, Request, Response } from 'express';
import supabase from '../config/supabase.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

const router = Router();

/**
 * GET /api/membership-plans
 * Get all membership plans for the current gym
 */
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const { gymId } = req.context!;
    
    console.log('Fetching membership plans for gym:', gymId);

    const { data: plans, error } = await supabase
      .from('membership_plans')
      .select('*')
      .eq('gym_id', gymId)
      .order('duration_days', { ascending: true, nullsFirst: true });

    console.log('Membership plans result:', { plans, error });

    if (error) {
      console.error('Error fetching membership plans:', error);
      throw createError('Failed to fetch membership plans', 500);
    }

    res.json({
      success: true,
      data: plans || [],
    });
  })
);

/**
 * POST /api/membership-plans
 * Create a new membership plan (owner only)
 */
router.post(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const { gymId, role } = req.context!;

    if (role !== 'owner') {
      throw createError('Only owners can create membership plans', 403);
    }

    const { name, durationDays, price } = req.body;

    if (!name) {
      throw createError('Plan name is required', 400);
    }

    const { data: plan, error } = await supabase
      .from('membership_plans')
      .insert({
        gym_id: gymId,
        name,
        duration_days: durationDays || null,
        price: price || null,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating membership plan:', error);
      throw createError('Failed to create membership plan', 500);
    }

    res.status(201).json({
      success: true,
      data: plan,
      message: 'Membership plan created successfully',
    });
  })
);

export default router;
