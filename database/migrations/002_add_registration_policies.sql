-- Migration: Add RLS policies for user registration
-- Run this in your Supabase SQL Editor

-- ============================================
-- POLICY: Allow authenticated users to create a new gym during registration
-- ============================================
CREATE POLICY "Authenticated users can create a gym"
    ON gyms FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- ============================================
-- POLICY: Allow authenticated users to create their own user record
-- ============================================
CREATE POLICY "Users can insert their own user record"
    ON users FOR INSERT
    TO authenticated
    WITH CHECK (id = auth.uid());

-- ============================================
-- POLICY: Allow users to update their own gym
-- ============================================
CREATE POLICY "Users can update their own gym"
    ON gyms FOR UPDATE
    USING (id = get_user_gym_id());

-- ============================================
-- POLICY: Allow users to create membership plans for their gym
-- ============================================
CREATE POLICY "Users can insert plans in their gym"
    ON membership_plans FOR INSERT
    TO authenticated
    WITH CHECK (gym_id = get_user_gym_id());
