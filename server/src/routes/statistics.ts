import { Router, Request, Response } from 'express';
import supabase from '../config/supabase.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

const router = Router();

/**
 * GET /api/statistics/members-by-plan
 * Get count of members by membership plan type
 */
router.get(
  '/members-by-plan',
  asyncHandler(async (req: Request, res: Response) => {
    const { gymId } = req.context!;
    const today = new Date().toISOString().split('T')[0];

    // Get active memberships with plan details
    const { data: memberships, error } = await supabase
      .from('memberships')
      .select(`
        id,
        member_id,
        membership_plan_id,
        membership_plans (
          id,
          name,
          duration_days,
          price
        ),
        members!inner (
          gym_id
        )
      `)
      .eq('members.gym_id', gymId)
      .eq('status', 'active')
      .lte('start_date', today)
      .gte('end_date', today);

    if (error) {
      console.error('Error fetching members by plan:', error);
      throw createError('Failed to fetch members by plan', 500);
    }

    // Group by plan type (daily/monthly/annual only)
    const planCategories: Record<string, { count: number; members: string[]; planName: string; revenue: number }> = {
      daily: { count: 0, members: [], planName: 'Daily Pass', revenue: 0 },
      monthly: { count: 0, members: [], planName: 'Monthly Pass', revenue: 0 },
      annual: { count: 0, members: [], planName: 'Annual Pass', revenue: 0 },
    };

    (memberships || []).forEach((m) => {
      const plan = m.membership_plans as any;
      if (!plan) return;

      const days = plan.duration_days || 0;
      const price = parseFloat(plan.price) || 0;
      let category = 'monthly'; // default

      if (days <= 1) category = 'daily';
      else if (days <= 31) category = 'monthly';
      else category = 'annual';

      planCategories[category].count++;
      planCategories[category].members.push(m.member_id);
      planCategories[category].revenue += price;
    });

    const result = Object.entries(planCategories).map(([key, value]) => ({
      category: key,
      planName: value.planName,
      memberCount: value.count,
      totalRevenue: value.revenue,
    }));

    res.json({
      success: true,
      data: result,
    });
  })
);

/**
 * GET /api/statistics/revenue
 * Get revenue statistics
 */
router.get(
  '/revenue',
  asyncHandler(async (req: Request, res: Response) => {
    const { gymId } = req.context!;
    
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    // Start of current month
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfMonthStr = startOfMonth.toISOString().split('T')[0];
    
    // Start of current week (Sunday)
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    const startOfWeekStr = startOfWeek.toISOString().split('T')[0];

    // Get all memberships created in different time periods
    const { data: allMemberships, error } = await supabase
      .from('memberships')
      .select(`
        id,
        created_at,
        membership_plans!inner (
          price,
          gym_id
        )
      `)
      .eq('membership_plans.gym_id', gymId);

    if (error) {
      console.error('Error fetching revenue:', error);
      throw createError('Failed to fetch revenue data', 500);
    }

    let dailyRevenue = 0;
    let weeklyRevenue = 0;
    let monthlyRevenue = 0;
    let totalRevenue = 0;

    (allMemberships || []).forEach((m) => {
      const price = parseFloat((m.membership_plans as any)?.price) || 0;
      const createdDate = m.created_at.split('T')[0];
      
      totalRevenue += price;

      if (createdDate === todayStr) {
        dailyRevenue += price;
      }
      if (createdDate >= startOfWeekStr) {
        weeklyRevenue += price;
      }
      if (createdDate >= startOfMonthStr) {
        monthlyRevenue += price;
      }
    });

    res.json({
      success: true,
      data: {
        dailyRevenue,
        weeklyRevenue,
        monthlyRevenue,
        totalRevenue,
        period: {
          today: todayStr,
          weekStart: startOfWeekStr,
          monthStart: startOfMonthStr,
        },
      },
    });
  })
);

/**
 * GET /api/statistics/plan-distribution
 * Get pie chart data for membership plan distribution
 */
router.get(
  '/plan-distribution',
  asyncHandler(async (req: Request, res: Response) => {
    const { gymId } = req.context!;
    const today = new Date().toISOString().split('T')[0];

    const { data: memberships, error } = await supabase
      .from('memberships')
      .select(`
        membership_plans!inner (
          name,
          duration_days,
          gym_id
        )
      `)
      .eq('membership_plans.gym_id', gymId)
      .eq('status', 'active')
      .lte('start_date', today)
      .gte('end_date', today);

    if (error) {
      console.error('Error fetching plan distribution:', error);
      throw createError('Failed to fetch plan distribution', 500);
    }

    const planCounts: Record<string, number> = {};
    let total = 0;

    (memberships || []).forEach((m) => {
      const planName = (m.membership_plans as any)?.name || 'Unknown';
      planCounts[planName] = (planCounts[planName] || 0) + 1;
      total++;
    });

    const distribution = Object.entries(planCounts).map(([name, count]) => ({
      name,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0,
    }));

    res.json({
      success: true,
      data: distribution,
      meta: { totalActiveMembers: total },
    });
  })
);

/**
 * GET /api/statistics/check-in-patterns
 * Get check-in patterns by day of week and hour
 */
router.get(
  '/check-in-patterns',
  asyncHandler(async (req: Request, res: Response) => {
    const { gymId } = req.context!;
    
    // Get last 30 days of check-ins
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data: checkIns, error } = await supabase
      .from('check_ins')
      .select('check_in_at')
      .eq('gym_id', gymId)
      .gte('check_in_at', thirtyDaysAgo.toISOString());

    if (error) {
      console.error('Error fetching check-in patterns:', error);
      throw createError('Failed to fetch check-in patterns', 500);
    }

    // Group by day of week
    const dayOfWeekCounts = [0, 0, 0, 0, 0, 0, 0]; // Sun-Sat
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    
    // Group by hour
    const hourCounts: number[] = Array(24).fill(0);

    (checkIns || []).forEach((ci) => {
      const date = new Date(ci.check_in_at);
      dayOfWeekCounts[date.getDay()]++;
      hourCounts[date.getHours()]++;
    });

    const byDayOfWeek = dayOfWeekCounts.map((count, index) => ({
      day: dayNames[index],
      dayIndex: index,
      count,
    }));

    const byHour = hourCounts.map((count, hour) => ({
      hour,
      hourLabel: `${hour.toString().padStart(2, '0')}:00`,
      count,
    }));

    // Find peak times
    const peakDay = byDayOfWeek.reduce((max, curr) => curr.count > max.count ? curr : max);
    const peakHour = byHour.reduce((max, curr) => curr.count > max.count ? curr : max);
    const slowestDay = byDayOfWeek.reduce((min, curr) => curr.count < min.count ? curr : min);

    res.json({
      success: true,
      data: {
        byDayOfWeek,
        byHour,
        insights: {
          peakDay: peakDay.day,
          peakDayCount: peakDay.count,
          slowestDay: slowestDay.day,
          slowestDayCount: slowestDay.count,
          peakHour: peakHour.hourLabel,
          peakHourCount: peakHour.count,
        },
      },
    });
  })
);

/**
 * GET /api/statistics/membership-trends
 * Get membership trends over time
 */
router.get(
  '/membership-trends',
  asyncHandler(async (req: Request, res: Response) => {
    const { gymId } = req.context!;
    
    // Get last 6 months of data
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const { data: memberships, error } = await supabase
      .from('memberships')
      .select(`
        created_at,
        status,
        membership_plans!inner (
          name,
          price,
          gym_id
        )
      `)
      .eq('membership_plans.gym_id', gymId)
      .gte('created_at', sixMonthsAgo.toISOString());

    if (error) {
      console.error('Error fetching membership trends:', error);
      throw createError('Failed to fetch membership trends', 500);
    }

    // Group by month
    const monthlyData: Record<string, { newMemberships: number; revenue: number }> = {};
    
    (memberships || []).forEach((m) => {
      const date = new Date(m.created_at);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const price = parseFloat((m.membership_plans as any)?.price) || 0;

      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { newMemberships: 0, revenue: 0 };
      }
      monthlyData[monthKey].newMemberships++;
      monthlyData[monthKey].revenue += price;
    });

    const trends = Object.entries(monthlyData)
      .map(([month, data]) => ({
        month,
        monthLabel: new Date(month + '-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        ...data,
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    // Calculate growth rate
    let growthRate = 0;
    if (trends.length >= 2) {
      const current = trends[trends.length - 1].newMemberships;
      const previous = trends[trends.length - 2].newMemberships;
      if (previous > 0) {
        growthRate = Math.round(((current - previous) / previous) * 100);
      }
    }

    res.json({
      success: true,
      data: {
        trends,
        growthRate,
      },
    });
  })
);

/**
 * GET /api/statistics/retention
 * Get member retention statistics
 */
router.get(
  '/retention',
  asyncHandler(async (req: Request, res: Response) => {
    const { gymId } = req.context!;
    const today = new Date().toISOString().split('T')[0];

    // Get all members with their latest membership status
    const { data: members, error: membersError } = await supabase
      .from('members')
      .select('id, created_at')
      .eq('gym_id', gymId);

    if (membersError) {
      console.error('Error fetching members for retention:', membersError);
      throw createError('Failed to fetch retention data', 500);
    }

    const { data: activeMemberships, error: membershipError } = await supabase
      .from('memberships')
      .select('member_id')
      .eq('status', 'active')
      .lte('start_date', today)
      .gte('end_date', today);

    if (membershipError) {
      console.error('Error fetching active memberships:', membershipError);
    }

    const activeMemberIds = new Set((activeMemberships || []).map(m => m.member_id));
    const totalMembers = members?.length || 0;
    const activeMembers = activeMemberIds.size;
    const inactiveMembers = totalMembers - activeMembers;
    const retentionRate = totalMembers > 0 ? Math.round((activeMembers / totalMembers) * 100) : 0;

    res.json({
      success: true,
      data: {
        totalMembers,
        activeMembers,
        inactiveMembers,
        retentionRate,
      },
    });
  })
);

/**
 * GET /api/statistics/revenue-detailed
 * Get detailed revenue with weekly breakdown
 */
router.get(
  '/revenue-detailed',
  asyncHandler(async (req: Request, res: Response) => {
    const { gymId } = req.context!;
    
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    // Get last 4 weeks of data
    const fourWeeksAgo = new Date(today);
    fourWeeksAgo.setDate(today.getDate() - 28);
    
    // Get all memberships for last 4 weeks
    const { data: allMemberships, error } = await supabase
      .from('memberships')
      .select(`
        id,
        created_at,
        membership_plans!inner (
          price,
          duration_days,
          name,
          gym_id
        )
      `)
      .eq('membership_plans.gym_id', gymId)
      .gte('created_at', fourWeeksAgo.toISOString());

    if (error) {
      console.error('Error fetching detailed revenue:', error);
      throw createError('Failed to fetch detailed revenue data', 500);
    }

    // Calculate daily revenue for today
    let todayRevenue = 0;
    let todayDailyPasses = 0;
    let todayMonthlyPasses = 0;
    let todayAnnualPasses = 0;

    // Weekly breakdown - Calendar weeks of current month
    const weeklyData: {
      weekLabel: string;
      weekStart: string;
      weekEnd: string;
      revenue: number;
      dailyCount: number;
      monthlyCount: number;
      annualCount: number;
    }[] = [];

    // Get the first day of the current month
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    
    // Initialize calendar weeks for the current month
    let weekNum = 1;
    let weekStart = new Date(firstDayOfMonth);
    
    while (weekStart <= lastDayOfMonth && weekNum <= 5) {
      const weekEnd = new Date(weekStart);
      // End of week is either 6 days later or end of month, whichever comes first
      weekEnd.setDate(weekStart.getDate() + 6);
      if (weekEnd > lastDayOfMonth) {
        weekEnd.setTime(lastDayOfMonth.getTime());
      }
      
      // Only add week if it has started (weekStart <= today)
      const isCurrentOrPastWeek = weekStart <= today;
      
      weeklyData.push({
        weekLabel: `Week ${weekNum}`,
        weekStart: weekStart.toISOString().split('T')[0],
        weekEnd: weekEnd.toISOString().split('T')[0],
        revenue: 0,
        dailyCount: 0,
        monthlyCount: 0,
        annualCount: 0,
      });
      
      // Move to next week
      weekStart = new Date(weekEnd);
      weekStart.setDate(weekStart.getDate() + 1);
      weekNum++;
    }

    // Monthly totals (current month and last 3 months)
    const monthlyData: {
      monthLabel: string;
      month: string;
      revenue: number;
      dailyCount: number;
      monthlyCount: number;
      annualCount: number;
    }[] = [];

    // Initialize 4 months
    for (let i = 0; i < 4; i++) {
      const monthDate = new Date(today.getFullYear(), today.getMonth() - i, 1);
      monthlyData.push({
        monthLabel: monthDate.toLocaleString('default', { month: 'short', year: 'numeric' }),
        month: `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`,
        revenue: 0,
        dailyCount: 0,
        monthlyCount: 0,
        annualCount: 0,
      });
    }
    monthlyData.reverse(); // Oldest first

    // Helper to categorize plan
    function categorizePlan(durationDays: number): 'daily' | 'monthly' | 'annual' {
      if (durationDays <= 1) return 'daily';
      if (durationDays <= 31) return 'monthly';
      return 'annual';
    }

    // Process memberships
    (allMemberships || []).forEach((m) => {
      const plan = m.membership_plans as any;
      const price = parseFloat(plan?.price) || 0;
      const durationDays = plan?.duration_days || 0;
      const category = categorizePlan(durationDays);
      const createdDate = m.created_at.split('T')[0];
      const createdMonth = createdDate.substring(0, 7);

      // Today's stats
      if (createdDate === todayStr) {
        todayRevenue += price;
        if (category === 'daily') todayDailyPasses++;
        else if (category === 'monthly') todayMonthlyPasses++;
        else todayAnnualPasses++;
      }

      // Weekly breakdown
      for (const week of weeklyData) {
        if (createdDate >= week.weekStart && createdDate <= week.weekEnd) {
          week.revenue += price;
          if (category === 'daily') week.dailyCount++;
          else if (category === 'monthly') week.monthlyCount++;
          else week.annualCount++;
          break;
        }
      }

      // Monthly breakdown
      for (const month of monthlyData) {
        if (createdMonth === month.month) {
          month.revenue += price;
          if (category === 'daily') month.dailyCount++;
          else if (category === 'monthly') month.monthlyCount++;
          else month.annualCount++;
          break;
        }
      }
    });

    res.json({
      success: true,
      data: {
        today: {
          date: todayStr,
          revenue: todayRevenue,
          dailyPasses: todayDailyPasses,
          monthlyPasses: todayMonthlyPasses,
          annualPasses: todayAnnualPasses,
        },
        weekly: weeklyData,
        monthly: monthlyData,
      },
    });
  })
);

/**
 * GET /api/statistics/daily-members
 * Get all members with daily passes (walk-ins) for today and recent days
 */
router.get(
  '/daily-members',
  asyncHandler(async (req: Request, res: Response) => {
    const { gymId } = req.context!;
    
    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);
    
    // Get memberships with daily plans (duration <= 1 day) created in the last 7 days
    const { data: memberships, error } = await supabase
      .from('memberships')
      .select(`
        id,
        start_date,
        end_date,
        created_at,
        membership_plans!inner (
          id,
          name,
          duration_days,
          price,
          gym_id
        ),
        members!inner (
          id,
          full_name,
          phone,
          email,
          gym_id
        )
      `)
      .eq('membership_plans.gym_id', gymId)
      .lte('membership_plans.duration_days', 1)
      .gte('created_at', sevenDaysAgo.toISOString())
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching daily members:', error);
      throw createError('Failed to fetch daily members', 500);
    }

    // Format the data
    const dailyMembers = (memberships || []).map((m) => {
      const member = m.members as any;
      const plan = m.membership_plans as any;
      return {
        id: m.id,
        memberName: member?.full_name || 'Unknown',
        phone: member?.phone || '',
        email: member?.email || '',
        planName: plan?.name || 'Daily Pass',
        price: parseFloat(plan?.price) || 0,
        date: m.created_at.split('T')[0],
        startDate: m.start_date,
        endDate: m.end_date,
      };
    });

    // Group by date
    const byDate: Record<string, typeof dailyMembers> = {};
    dailyMembers.forEach((dm) => {
      if (!byDate[dm.date]) {
        byDate[dm.date] = [];
      }
      byDate[dm.date].push(dm);
    });

    // Calculate totals
    const totalToday = dailyMembers.filter(
      (dm) => dm.date === today.toISOString().split('T')[0]
    ).length;
    const totalRevenue = dailyMembers.reduce((sum, dm) => sum + dm.price, 0);

    res.json({
      success: true,
      data: {
        members: dailyMembers,
        byDate,
        totalCount: dailyMembers.length,
        totalToday,
        totalRevenue,
      },
    });
  })
);

export default router;
