import { VercelRequest, VercelResponse } from '@vercel/node';
import { withAuth } from './_middleware.js';
import supabase from '../server/src/config/supabase.js';
import { createError } from '../server/src/middleware/errorHandler.js';

async function handler(req: VercelRequest, res: VercelResponse) {
  const { method } = req;
  const { gymId } = (req as any).context!;

  if (method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).end(`Method ${method} Not Allowed`);
  }

  const { type } = req.query;

  switch (type) {
    case 'summary':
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

      const summary = {
        activeMembersCount: activeMembersCount || 0,
        checkInsToday: checkInsToday || 0,
        newMembersLastXDays: newMembersCount || 0,
        rangeDays,
      };

      res.json({
        success: true,
        data: summary,
      });
      break;

    case 'checkins-per-day':
      // Parse range parameter
      const chartRangeParam = (req.query.range as string) || '30d';
      const chartRangeDays = chartRangeParam === '7d' ? 7 : chartRangeParam === '90d' ? 90 : 30;
      
      const chartToday = new Date();
      const chartStartDate = new Date(chartToday);
      chartStartDate.setDate(chartStartDate.getDate() - chartRangeDays + 1);
      const chartStartStr = chartStartDate.toISOString().split('T')[0];

      // Get all check-ins in the date range
      const { data: checkIns, error: chartError } = await supabase
        .from('check_ins')
        .select('check_in_at')
        .eq('gym_id', gymId)
        .gte('check_in_at', `${chartStartStr}T00:00:00.000Z`)
        .order('check_in_at', { ascending: true });

      if (chartError) {
        console.error('Error fetching check-ins for chart:', chartError);
        throw createError('Failed to fetch check-in data', 500);
      }

      // Group by day
      const checkInsPerDay: Record<string, number> = {};
      
      // Initialize all days in range with 0
      for (let i = 0; i < chartRangeDays; i++) {
        const date = new Date(chartStartDate);
        date.setDate(date.getDate() + i);
        const dateStr = date.toISOString().split('T')[0];
        checkInsPerDay[dateStr] = 0;
      }

      // Count check-ins per day
      checkIns?.forEach((checkIn) => {
        const date = new Date(checkIn.check_in_at).toISOString().split('T')[0];
        if (checkInsPerDay.hasOwnProperty(date)) {
          checkInsPerDay[date]++;
        }
      });

      // Convert to array format for charting
      const chartData = Object.entries(checkInsPerDay).map(([date, count]) => ({
        date,
        checkIns: count,
      }));

      res.json({
        success: true,
        data: chartData,
      });
      break;

    default:
      res.status(400).json({
        success: false,
        error: 'Invalid type parameter. Use "summary" or "checkins-per-day"',
      });
  }
}

export default withAuth(handler);