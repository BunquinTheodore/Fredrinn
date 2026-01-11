import { VercelRequest, VercelResponse } from '@vercel/node';
import { withAuth } from './_middleware.js';
import supabase from '../server/src/config/supabase.js';
import { createError } from '../server/src/middleware/errorHandler.js';

async function handler(req: VercelRequest, res: VercelResponse) {
  const { method } = req;
  const { gymId, role } = (req as any).context!;

  switch (method) {
    case 'GET':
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
      break;

    case 'POST':
      if (role !== 'owner') {
        throw createError('Only owners can create membership plans', 403);
      }

      const { name, durationDays, price } = req.body;

      if (!name) {
        throw createError('Plan name is required', 400);
      }

      const { data: plan, error: insertError } = await supabase
        .from('membership_plans')
        .insert({
          gym_id: gymId,
          name,
          duration_days: durationDays || null,
          price: price || null,
        })
        .select()
        .single();

      if (insertError) {
        console.error('Error creating membership plan:', insertError);
        throw createError('Failed to create membership plan', 500);
      }

      res.status(201).json({
        success: true,
        data: plan,
        message: 'Membership plan created successfully',
      });
      break;

    default:
      res.setHeader('Allow', ['GET', 'POST']);
      res.status(405).end(`Method ${method} Not Allowed`);
  }
}

export default withAuth(handler);