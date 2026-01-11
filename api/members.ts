import { VercelRequest, VercelResponse } from '@vercel/node';
import { withAuth } from './_middleware.js';
import supabase from '../server/src/config/supabase.js';
import { createError } from '../server/src/middleware/errorHandler.js';
import { validateBody, createMemberSchema } from '../server/src/validation/schemas.js';

async function handler(req: VercelRequest, res: VercelResponse) {
  const { method } = req;
  const { gymId } = (req as any).context!;

  switch (method) {
    case 'GET':
      const { id } = req.query;
      
      if (id && typeof id === 'string') {
        // Get single member
        const { data: member, error } = await supabase
          .from('members')
          .select(`
            *,
            memberships (
              id,
              start_date,
              end_date,
              status,
              membership_plans (
                id,
                name,
                duration_days,
                price
              )
            )
          `)
          .eq('id', id)
          .eq('gym_id', gymId)
          .single();

        if (error || !member) {
          throw createError('Member not found', 404);
        }

        res.json({
          success: true,
          data: member,
        });
      } else {
        // Search members
        const search = (req.query.search as string) || '';
        const today = new Date().toISOString().split('T')[0];

        // Build query
        let query = supabase
          .from('members')
          .select(`
            id,
            full_name,
            phone,
            email,
            is_active,
            memberships (
              id,
              start_date,
              end_date,
              status,
              membership_plans (
                name
              )
            )
          `)
          .eq('gym_id', gymId)
          .eq('is_active', true)
          .order('full_name');

        // Add search filter if provided
        if (search) {
          query = query.or(`full_name.ilike.%${search}%,phone.ilike.%${search}%`);
        }

        // Limit results
        query = query.limit(50);

        const { data: members, error } = await query;

        if (error) {
          console.error('Error searching members:', error);
          throw createError('Failed to search members', 500);
        }

        // Get last check-in for each member
        const memberIds = members?.map((m) => m.id) || [];
        let lastCheckIns: Record<string, string> = {};

        if (memberIds.length > 0) {
          const { data: checkIns } = await supabase
            .from('check_ins')
            .select('member_id, check_in_at')
            .in('member_id', memberIds)
            .order('check_in_at', { ascending: false });

          // Get the most recent check-in for each member
          checkIns?.forEach((ci) => {
            if (!lastCheckIns[ci.member_id]) {
              lastCheckIns[ci.member_id] = ci.check_in_at;
            }
          });
        }

        // Transform results
        const results = (members || []).map((member) => {
          // Find active membership (covers today and is active)
          const memberships = member.memberships as any[] || [];
          const activeMembership = memberships.find(
            (m) =>
              m.status === 'active' &&
              m.start_date <= today &&
              m.end_date >= today
          );

          // If no active membership, find the most recent one
          const latestMembership = memberships.sort(
            (a, b) => new Date(b.end_date).getTime() - new Date(a.end_date).getTime()
          )[0];

          let membershipStatus: 'active' | 'expired' | 'none' = 'none';
          let planName: string | null = null;
          let endDate: string | null = null;

          if (activeMembership) {
            membershipStatus = 'active';
            planName = activeMembership.membership_plans?.name || null;
            endDate = activeMembership.end_date;
          } else if (latestMembership) {
            membershipStatus = 'expired';
            planName = latestMembership.membership_plans?.name || null;
            endDate = latestMembership.end_date;
          }

          return {
            id: member.id,
            full_name: member.full_name,
            phone: member.phone,
            email: member.email,
            is_active: member.is_active,
            membership_status: membershipStatus,
            membership_plan_name: planName,
            membership_end_date: endDate,
            last_check_in: lastCheckIns[member.id] || null,
          };
        });

        res.json({
          success: true,
          data: results,
        });
      }
      break;

    case 'POST':
      // Validate request body
      const validation = validateBody(createMemberSchema, req.body);
      if (!validation.success) {
        throw createError(validation.error, 400);
      }

      const data = validation.data;

      // Create member record
      const { data: member, error: memberError } = await supabase
        .from('members')
        .insert({
          gym_id: gymId,
          full_name: data.fullName,
          email: data.email || null,
          phone: data.phone,
          origin: data.origin || null,
          notes: data.notes || null,
          is_active: true,
        })
        .select()
        .single();

      if (memberError) {
        console.error('Error creating member:', memberError);
        throw createError('Failed to create member', 500);
      }

      let activeMembership = null;

      // If initial plan is provided, create membership
      if (data.initialPlanId) {
        // Get plan details to calculate end date
        const { data: plan, error: planError } = await supabase
          .from('membership_plans')
          .select('*')
          .eq('id', data.initialPlanId)
          .eq('gym_id', gymId)
          .single();

        if (planError || !plan) {
          throw createError('Invalid membership plan', 400);
        }

        const startDate = data.startDate || new Date().toISOString().split('T')[0];
        const durationDays = plan.duration_days || 1;
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + durationDays - 1);

        const { data: membership, error: membershipError } = await supabase
          .from('memberships')
          .insert({
            member_id: member.id,
            membership_plan_id: data.initialPlanId,
            start_date: startDate,
            end_date: endDate.toISOString().split('T')[0],
            status: 'active',
          })
          .select()
          .single();

        if (membershipError) {
          console.error('Error creating membership:', membershipError);
          // Member was created, but membership failed - log but don't fail
        } else {
          activeMembership = {
            id: membership.id,
            planName: plan.name,
            startDate: membership.start_date,
            endDate: membership.end_date,
            status: membership.status,
          };
        }
      }

      const response = {
        ...member,
        activeMembership,
      };

      res.status(201).json({
        success: true,
        data: response,
        message: 'Member created successfully',
      });
      break;

    default:
      res.setHeader('Allow', ['GET', 'POST']);
      res.status(405).end(`Method ${method} Not Allowed`);
  }
}

export default withAuth(handler);