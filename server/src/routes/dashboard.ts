import { Router, Request, Response } from 'express';
import supabase from '../config/supabase.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';
import { DashboardSummary, CheckInsPerDay } from '../types/index.js';

const router = Router();

/**
 * GET /api/dashboard/summary
 * Get dashboard summary statistics
 */
router.get(
  '/summary',
  asyncHandler(async (req: Request, res: Response) => {
    const { gymId } = req.context!;
    
    // Parse range parameter
    const rangeParam = (req.query.range as string) || '7d';
    const rangeDays = rangeParam === '30d' ? 30 : rangeParam === '90d' ? 90 : 7;
    
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const rangeStartDate = new Date(today);
    rangeStartDate.setDate(rangeStartDate.getDate() - rangeDays);
    const rangeStartStr = rangeStartDate.toISOString();

    // 1. Active members count (members with active membership covering today)
    const { count: activeMembersCount, error: membersError } = await supabase
      .from('memberships')
      .select('id, members!inner(gym_id)', { count: 'exact', head: true })
      .eq('members.gym_id', gymId)
      .eq('status', 'active')
      .lte('start_date', todayStr)
      .gte('end_date', todayStr);

    if (membersError) {
      console.error('Error counting active members:', membersError);
    }

    // 2. Check-ins today
    const startOfDay = `${todayStr}T00:00:00.000Z`;
    const endOfDay = `${todayStr}T23:59:59.999Z`;

    const { count: checkInsToday, error: checkInsError } = await supabase
      .from('check_ins')
      .select('id', { count: 'exact', head: true })
      .eq('gym_id', gymId)
      .gte('check_in_at', startOfDay)
      .lte('check_in_at', endOfDay);

    if (checkInsError) {
      console.error('Error counting check-ins:', checkInsError);
    }

    // 3. New members in last X days
    const { count: newMembersCount, error: newMembersError } = await supabase
      .from('members')
      .select('id', { count: 'exact', head: true })
      .eq('gym_id', gymId)
      .gte('created_at', rangeStartStr);

    if (newMembersError) {
      console.error('Error counting new members:', newMembersError);
    }

    const summary: DashboardSummary = {
      activeMembersCount: activeMembersCount || 0,
      checkInsToday: checkInsToday || 0,
      newMembersLastXDays: newMembersCount || 0,
      rangeDays,
    };

    res.json({
      success: true,
      data: summary,
    });
  })
);

/**
 * GET /api/dashboard/checkins-per-day
 * Get check-ins per day for charting
 */
router.get(
  '/checkins-per-day',
  asyncHandler(async (req: Request, res: Response) => {
    const { gymId } = req.context!;
    
    // Parse range parameter
    const rangeParam = (req.query.range as string) || '30d';
    const rangeDays = rangeParam === '7d' ? 7 : rangeParam === '90d' ? 90 : 30;
    
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - rangeDays + 1);
    const startStr = startDate.toISOString().split('T')[0];

    // Get all check-ins in the date range
    const { data: checkIns, error } = await supabase
      .from('check_ins')
      .select('check_in_at')
      .eq('gym_id', gymId)
      .gte('check_in_at', `${startStr}T00:00:00.000Z`)
      .order('check_in_at');

    if (error) {
      console.error('Error fetching check-ins per day:', error);
      throw createError('Failed to fetch check-ins data', 500);
    }

    // Group by date
    const countsByDate: Record<string, number> = {};
    
    // Initialize all dates in range with 0
    for (let i = 0; i < rangeDays; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      countsByDate[dateStr] = 0;
    }

    // Count check-ins per date
    (checkIns || []).forEach((ci) => {
      const dateStr = ci.check_in_at.split('T')[0];
      if (countsByDate[dateStr] !== undefined) {
        countsByDate[dateStr]++;
      }
    });

    // Convert to array
    const results: CheckInsPerDay[] = Object.entries(countsByDate)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      success: true,
      data: results,
      meta: {
        rangeDays,
        startDate: startStr,
        endDate: today.toISOString().split('T')[0],
      },
    });
  })
);

/**
 * GET /api/dashboard/top-members
 * Get top members by check-ins this month
 */
router.get(
  '/top-members',
  asyncHandler(async (req: Request, res: Response) => {
    const { gymId } = req.context!;
    
    // Start of current month
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startStr = startOfMonth.toISOString();

    // Get check-ins grouped by member for this month
    const { data: checkIns, error } = await supabase
      .from('check_ins')
      .select(`
        member_id,
        members (
          full_name
        )
      `)
      .eq('gym_id', gymId)
      .gte('check_in_at', startStr);

    if (error) {
      console.error('Error fetching top members:', error);
      throw createError('Failed to fetch top members', 500);
    }

    // Count check-ins per member
    const memberCounts: Record<string, { name: string; count: number }> = {};
    
    (checkIns || []).forEach((ci) => {
      const memberId = ci.member_id;
      const memberName = (ci.members as any)?.full_name || 'Unknown';
      
      if (!memberCounts[memberId]) {
        memberCounts[memberId] = { name: memberName, count: 0 };
      }
      memberCounts[memberId].count++;
    });

    // Sort by count and get top 10
    const topMembers = Object.entries(memberCounts)
      .map(([id, data]) => ({
        member_id: id,
        member_name: data.name,
        check_in_count: data.count,
      }))
      .sort((a, b) => b.check_in_count - a.check_in_count)
      .slice(0, 10);

    res.json({
      success: true,
      data: topMembers,
    });
  })
);

export default router;
