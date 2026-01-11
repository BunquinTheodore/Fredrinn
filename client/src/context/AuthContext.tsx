import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import type { User, Session } from '@supabase/supabase-js';

interface Gym {
  id: string;
  name: string;
  owner_name?: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  gym: Gym | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, gymName: string, ownerName: string) => Promise<{ error: Error | null }>;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [gym, setGym] = useState<Gym | null>(null);
  const [loading, setLoading] = useState(true);
  const isLoggingOutRef = useRef(false);
  const hasInitializedRef = useRef(false);

  useEffect(() => {
    // Prevent double initialization in React Strict Mode
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;
    
    console.log('AuthContext: Initializing...');
    
    // Get initial session
    supabase.auth.getSession()
      .then(async ({ data: { session }, error }) => {
        console.log('AuthContext: Got session', { session: !!session, error });
        if (error) {
          console.error('Error getting session:', error);
          setLoading(false);
          return;
        }
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          console.log('AuthContext: User found, handling session...');
          await handleUserSession(session.user);
        } else {
          console.log('AuthContext: No user, setting loading to false');
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Failed to get session:', err);
        setLoading(false);
      });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('AuthContext: Auth state changed', { event });
      
      // If we're in the middle of logging out, don't process
      if (isLoggingOutRef.current) {
        console.log('AuthContext: Ignoring auth change during logout');
        return;
      }
      
      // Skip INITIAL_SESSION as we handle it above
      if (event === 'INITIAL_SESSION') {
        return;
      }
      
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        await handleUserSession(session.user);
      } else {
        setGym(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Handle user session - check if gym exists, create if needed
  const handleUserSession = async (user: User) => {
    try {
      console.log('handleUserSession: Starting for user', user.id);
      
      // First check if user has a user record with a timeout
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Query timeout')), 5000)
      );
      
      const queryPromise = supabase
        .from('users')
        .select('gym_id, full_name')
        .eq('id', user.id)
        .maybeSingle();

      let userData = null;
      let userError = null;
      
      try {
        const result = await Promise.race([queryPromise, timeoutPromise]);
        userData = result.data;
        userError = result.error;
      } catch (e) {
        console.log('handleUserSession: Query timed out or failed, assuming new user');
        // Query timed out - likely RLS issue, treat as new user
      }

      console.log('handleUserSession: User data query result', { userData, userError });

      if (userError) {
        console.error('Error fetching user:', userError);
        // Force logout so user sees login screen instead of being stuck
        isLoggingOutRef.current = true;
        await supabase.auth.signOut();
        setUser(null);
        setSession(null);
        setGym(null);
        setLoading(false);
        isLoggingOutRef.current = false;
        return;
      }

      if (!userData) {
        console.log('handleUserSession: No user record found, forcing logout');
        // Logout so the app shows the login/register screens
        isLoggingOutRef.current = true;
        await supabase.auth.signOut();
        setUser(null);
        setSession(null);
        setGym(null);
        setLoading(false);
        isLoggingOutRef.current = false;
        return;
      }

      console.log('handleUserSession: User record exists, fetching gym');
      
      // User record exists, fetch their gym
      if (userData?.gym_id) {
        const { data: gymData, error: gymError } = await supabase
          .from('gyms')
          .select('*')
          .eq('id', userData.gym_id)
          .single();

        if (gymError) {
          console.error('Error fetching gym:', gymError);
        } else {
          console.log('handleUserSession: Gym fetched successfully', gymData);
          setGym({
            ...gymData,
            owner_name: userData.full_name,
          });
        }
      }
    } catch (error) {
      console.error('Error in handleUserSession:', error);
    } finally {
      console.log('handleUserSession: Setting loading to false');
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return { error };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signUp = async (email: string, password: string, gymName: string, ownerName: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            gym_name: gymName,
            owner_name: ownerName,
          },
        },
      });

      if (error) return { error };

      // Check if we have a session (auto-confirm enabled) or need email verification
      if (data.session) {
        // User is immediately authenticated, create gym and user records
        const { data: newGym, error: gymError } = await supabase
          .from('gyms')
          .insert({
            name: gymName,
          })
          .select()
          .single();

        if (gymError) {
          console.error('Error creating gym:', gymError);
          return { error: gymError };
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
          // Don't fail registration if plans creation fails
        }

        // Then create user record linking to gym
        const { error: userError } = await supabase
          .from('users')
          .insert({
            id: data.user!.id,
            gym_id: newGym.id,
            role: 'owner',
            full_name: ownerName,
          });

        if (userError) {
          console.error('Error creating user record:', userError);
          return { error: userError };
        }
      }
      // If no session, user needs to confirm email - gym will be created on first login

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signInWithGoogle = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      return { error };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setGym(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      gym,
      loading,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
