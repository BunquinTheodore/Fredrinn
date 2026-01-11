import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Dumbbell } from 'lucide-react';

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const hasRunRef = useRef(false);

  useEffect(() => {
    // Prevent double execution in React Strict Mode
    if (hasRunRef.current) return;
    hasRunRef.current = true;

    const handleCallback = async () => {
      const { data: { session }, error } = await supabase.auth.getSession();

      if (error) {
        console.error('Auth callback error:', error);
        navigate('/login');
        return;
      }

      if (session?.user) {
        // Check if user has a user record (linked to a gym)
        const { data: userData } = await supabase
          .from('users')
          .select('id, gym_id')
          .eq('id', session.user.id)
          .maybeSingle();

        if (!userData) {
          // User signed in with Google but doesn't have a gym yet
          // Check for pending registration data from localStorage
          const pendingRegistration = localStorage.getItem('pending_gym_registration');
          let gymName = `${session.user.user_metadata?.full_name || 'Owner'}'s Gym`;
          let ownerName = session.user.user_metadata?.full_name || 'Owner';

          if (pendingRegistration) {
            try {
              const data = JSON.parse(pendingRegistration);
              gymName = data.gymName || gymName;
              ownerName = data.ownerName || ownerName;
              localStorage.removeItem('pending_gym_registration');
            } catch (e) {
              console.error('Error parsing pending registration:', e);
            }
          }
          
          // Create gym first
          const { data: newGym, error: gymError } = await supabase
            .from('gyms')
            .insert({
              name: gymName,
            })
            .select()
            .single();

          if (gymError) {
            console.error('Error creating gym:', gymError);
            // If gym creation failed, redirect to manage anyway (user can set up later)
            navigate('/manage');
            return;
          }

          // Create default membership plans for the new gym
          const defaultPlans = [
            { gym_id: newGym.id, name: 'Daily', duration_days: 1, price: 60.00 },
            { gym_id: newGym.id, name: 'Monthly', duration_days: 30, price: 750.00 },
            { gym_id: newGym.id, name: 'Annual', duration_days: 365, price: 10000.00 },
          ];

          const { error: plansError } = await supabase
            .from('membership_plans')
            .insert(defaultPlans);

          if (plansError) {
            console.error('Error creating default membership plans:', plansError);
            // Don't fail if plans creation fails
          }
          
          // Create user record
          const { error: userError } = await supabase
            .from('users')
            .insert({
              id: session.user.id,
              gym_id: newGym.id,
              role: 'owner',
              full_name: ownerName,
            });

          if (userError) {
            console.error('Error creating user record:', userError);
          }
        }

        navigate('/manage');
      } else {
        navigate('/login');
      }
    };

    handleCallback();
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="text-center">
        <div className="p-4 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl inline-block mb-6">
          <Dumbbell className="w-12 h-12 text-white" />
        </div>
        <div className="w-12 h-12 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-slate-600 text-lg">Completing sign in...</p>
      </div>
    </div>
  );
}
