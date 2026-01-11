import { VercelRequest, VercelResponse } from '@vercel/node';
import { withAuth } from './_middleware.js';
import supabase from '../server/src/config/supabase.js';
import { createError } from '../server/src/middleware/errorHandler.js';
import { validateBody, createCheckInSchema } from '../server/src/validation/schemas.js';

async function handler(req: VercelRequest, res: VercelResponse) {
  const { method } = req;
  const { gymId, userId } = (req as any).context!;

  switch (method) {
    case 'GET':
      const { date } = req.query;
      const targetDate = (date as string) || new Date().toISOString().split('T')[0];

      const { data: checkIns, error } = await supabase
        .from('check_ins')
        .select(`
          id,
          check_in_at,
          membership_id,
          members (
            id,
            full_name
          )
        `)
        .eq('gym_id', gymId)
        .gte('check_in_at', `${targetDate}T00:00:00`)
        .lt('check_in_at', `${targetDate}T23:59:59`)
        .order('check_in_at', { ascending: false });

      if (error) {
        console.error('Error fetching check-ins:', error);
        throw createError('Failed to fetch check-ins', 500);
      }

      const today = new Date().toISOString().split('T')[0];
      const results = await Promise.all(
        (checkIns || []).map(async (checkIn) => {
          let membershipStatus: 'active' | 'expired' | 'drop-in' = 'drop-in';

          if (checkIn.membership_id) {
            const { data: membership } = await supabase
              .from('memberships')
              .select('status, start_date, end_date')
              .eq('id', checkIn.membership_id)
              .single();

            if (membership) {
              if (
                membership.status === 'active' &&
                membership.start_date <= today &&
                membership.end_date >= today
              ) {
                membershipStatus = 'active';
              } else {
                membershipStatus = 'expired';
              }
            }
          }

          return {
            id: checkIn.id,
            member_id: (checkIn.members as any)?.id,
            member_name: (checkIn.members as any)?.full_name,
            check_in_at: checkIn.check_in_at,
            membership_id: checkIn.membership_id,
            membership_status: membershipStatus,
          };
        })
      );

      res.json({
        success: true,
        data: results,
      });
      break;

    case 'POST':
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
      const { data: checkIn, error: checkInError } = await supabase
        .from('check_ins')
        .insert({
          member_id: memberId,
          gym_id: gymId,
          membership_id: membershipId,
          ...(userId ? { created_by: userId } : {}),
        })
        .select()
        .single();

      if (checkInError) {
        console.error('Error creating check-in:', checkInError);
        throw createError('Failed to create check-in', 500);
      }

      res.status(201).json({
        success: true,
        data: {
          id: checkIn.id,
          member_id: checkIn.member_id,
          member_name: member.full_name,
          check_in_at: checkIn.check_in_at,
          membership_id: checkIn.membership_id,
          membership_status: membershipStatus,
        },
        message: 'Check-in recorded successfully',
      });
      break;

    default:
      res.setHeader('Allow', ['GET', 'POST']);
      res.status(405).end(`Method ${method} Not Allowed`);
  }
}

export default withAuth(handler);