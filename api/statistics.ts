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
    case 'membership-distribution':
      const today = new Date().toISOString().split('T')[0];
      
      const { data: plans, error: plansError } = await supabase
        .from('membership_plans')
        .select(`
          id,
          name,
          memberships (
            id,
            status,
            start_date,
            end_date
          )
        `)
        .eq('gym_id', gymId);

      if (plansError) {
        console.error('Error fetching membership plans:', plansError);
        throw createError('Failed to fetch membership distribution', 500);
      }

      const distribution = (plans || []).map((plan) => {
        const activeMemberships = (plan.memberships as any[]).filter(
          (m) =>
            m.status === 'active' &&
            m.start_date <= today &&
            m.end_date >= today
        );

        return {
          name: plan.name,
          value: activeMemberships.length,
        };
      });

      res.json({
        success: true,
        data: distribution,
      });
      break;

    case 'revenue-trends':
      // Simple revenue calculation (this would need to be enhanced with actual payment data)
      const { data: memberships, error: membershipError } = await supabase
        .from('memberships')
        .select(`
          start_date,
          membership_plans (
            name,
            price
          )
        `)
        .eq('status', 'active')
        .gte('start_date', new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString());

      if (membershipError) {
        console.error('Error fetching revenue data:', membershipError);
        throw createError('Failed to fetch revenue trends', 500);
      }

      // Group by month and calculate revenue
      const revenueByMonth: Record<string, number> = {};
      
      (memberships || []).forEach((membership) => {
        const month = membership.start_date.substring(0, 7); // YYYY-MM
        const price = (membership.membership_plans as any)?.price || 0;
        
        if (!revenueByMonth[month]) {
          revenueByMonth[month] = 0;
        }
        revenueByMonth[month] += price;
      });

      const revenueData = Object.entries(revenueByMonth).map(([month, revenue]) => ({
        month,
        revenue,
      }));

      res.json({
        success: true,
        data: revenueData,
      });
      break;

    default:
      res.status(400).json({
        success: false,
        error: 'Invalid type parameter. Use "membership-distribution" or "revenue-trends"',
      });
  }
}

export default withAuth(handler);