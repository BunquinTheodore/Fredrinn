 -- Migration: Fix RLS policies for registration and multi-tenancy
-- Run this in your Supabase SQL Editor

-- ============================================
-- DROP EXISTING POLICIES TO RECREATE THEM
-- ============================================

-- Drop all existing policies
DROP POLICY IF EXISTS "Authenticated users can create a gym" ON gyms;
DROP POLICY IF EXISTS "Users can view their own gym" ON gyms;
DROP POLICY IF EXISTS "Users can update their own gym" ON gyms;
DROP POLICY IF EXISTS "Users can insert their own user record" ON users;
DROP POLICY IF EXISTS "Users can view users in their gym" ON users;

-- ============================================
-- GYMS TABLE POLICIES
-- ============================================

-- Allow any authenticated user to INSERT a new gym (for registration)
CREATE POLICY "Allow authenticated users to create gyms"
    ON gyms FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- Allow users to SELECT their own gym
CREATE POLICY "Users can view their own gym"
    ON gyms FOR SELECT
    TO authenticated
    USING (
        id IN (
            SELECT gym_id FROM users WHERE id = auth.uid()
        )
    );

-- Allow users to UPDATE their own gym
CREATE POLICY "Users can update their own gym"
    ON gyms FOR UPDATE
    TO authenticated
    USING (
        id IN (
            SELECT gym_id FROM users WHERE id = auth.uid()
        )
    );

-- ============================================
-- USERS TABLE POLICIES
-- ============================================

-- Allow any authenticated user to INSERT their own user record (for registration)
CREATE POLICY "Allow users to create their own record"
    ON users FOR INSERT
    TO authenticated
    WITH CHECK (id = auth.uid());

-- Allow users to SELECT users in their gym
CREATE POLICY "Users can view users in their gym"
    ON users FOR SELECT
    TO authenticated
    USING (
        gym_id IN (
            SELECT gym_id FROM users WHERE id = auth.uid()
        )
    );

-- ============================================
-- VERIFY POLICIES ARE ENABLED
-- ============================================

-- Ensure RLS is enabled (should already be, but just in case)
ALTER TABLE gyms ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
