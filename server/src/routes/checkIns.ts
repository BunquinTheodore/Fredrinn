import { Router, Request, Response } from 'express';
import supabase from '../config/supabase.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';
import { validateBody, createCheckInSchema, dateQuerySchema } from '../validation/schemas.js';
import { CheckInResponse, CheckInListItem } from '../types/index.js';

const router = Router();

/**
 * POST /api/check-ins
 * Create a new check-in for a member
 */
router.post(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const { gymId, userId } = req.context!;

    // Validate request body
    const validation = validateBody(createCheckInSchema, req.body);
    if (!validation.success) {
      throw createError(validation.error, 400);
    }

    const { memberId } = validation.data;
    const today = new Date().toISOString().split('T')[0];

    // Verify member exists and belongs to this gym
    const { data: member, error: memberError } = await supabase
      .from('members')
      .select('id, full_name, gym_id')
      .eq('id', memberId)
      .eq('gym_id', gymId)
      .single();

    if (memberError || !member) {
      throw createError('Member not found', 404);
    }

    // Find active membership that covers today
    const { data: activeMembership } = await supabase
      .from('memberships')
      .select('id, status, start_date, end_date')
      .eq('member_id', memberId)
      .eq('status', 'active')
      .lte('start_date', today)
      .gte('end_date', today)
      .order('end_date', { ascending: false })
      .limit(1)
      .single();

    // Determine membership status for the check-in
    let membershipId: string | null = null;
    let membershipStatus: 'active' | 'expired' | 'drop-in' = 'drop-in';

    if (activeMembership) {
      membershipId = activeMembership.id;
      membershipStatus = 'active';
    } else {
      // Check if they have an expired membership
      const { data: expiredMembership } = await supabase
        .from('memberships')
        .select('id')
        .eq('member_id', memberId)
        .lt('end_date', today)
        .limit(1)
        .single();

      if (expiredMembership) {
        membershipStatus = 'expired';
      }
    }

    // Create check-in record
    // Note: created_by is omitted in dev mode since there's no real auth user
    const { data: checkIn, error: checkInError } = await supabase
      .from('check_ins')
      .insert({
        member_id: memberId,
        gym_id: gymId,
        membership_id: membershipId,
        // Only set created_by if we have a real authenticated user (not dev mode)
        ...(process.env.NODE_ENV === 'production' && userId ? { created_by: userId } : {}),
      })
      .select()
      .single();

    if (checkInError) {
      console.error('Error creating check-in:', checkInError);
      throw createError('Failed to create check-in', 500);
    }

    const response: CheckInResponse = {
      id: checkIn.id,
      member_id: checkIn.member_id,
      member_name: member.full_name,
      check_in_at: checkIn.check_in_at,
      membership_id: checkIn.membership_id,
      membership_status: membershipStatus,
    };

    res.status(201).json({
      success: true,
      data: response,
      message: `Check-in recorded for ${member.full_name}`,
    });
  })
);

/**
 * GET /api/check-ins
 * Get check-ins for a specific date (defaults to today)
 */
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const { gymId } = req.context!;
    
    // Get date from query, default to today
    const dateStr = (req.query.date as string) || new Date().toISOString().split('T')[0];

    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      throw createError('Invalid date format. Use YYYY-MM-DD', 400);
    }

    // Query check-ins for the given date
    const startOfDay = `${dateStr}T00:00:00.000Z`;
    const endOfDay = `${dateStr}T23:59:59.999Z`;

    const { data: checkIns, error } = await supabase
      .from('check_ins')
      .select(`
        id,
        check_in_at,
        member_id,
        membership_id,
        members (
          full_name
        ),
        memberships (
          status,
          membership_plans (
            name
          )
        ),
        users:created_by (
          full_name
        )
      `)
      .eq('gym_id', gymId)
      .gte('check_in_at', startOfDay)
      .lte('check_in_at', endOfDay)
      .order('check_in_at', { ascending: false });

    if (error) {
      console.error('Error fetching check-ins:', error);
      throw createError('Failed to fetch check-ins', 500);
    }

    // Transform results
    const results: CheckInListItem[] = (checkIns || []).map((ci) => ({
      id: ci.id,
      check_in_at: ci.check_in_at,
      member_id: ci.member_id,
      member_name: (ci.members as any)?.full_name || 'Unknown',
      membership_plan_name: (ci.memberships as any)?.membership_plans?.name || null,
      membership_status: (ci.memberships as any)?.status || 'drop-in',
      created_by_name: (ci.users as any)?.full_name || null,
    }));

    res.json({
      success: true,
      data: results,
      meta: {
        date: dateStr,
        count: results.length,
      },
    });
  })
);

export default router;
