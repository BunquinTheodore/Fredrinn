-- Gym Member Management System - Simplified Database Schema
-- Single Gym Mode (No Multi-tenancy)
-- Optimized for Supabase (Postgres)

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLE: members (gym members)
-- ============================================
CREATE TABLE IF NOT EXISTS members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gym_id TEXT DEFAULT 'default-gym',
    full_name TEXT NOT NULL,
    email TEXT,
    phone TEXT NOT NULL,
    origin TEXT,  -- "where they are from"
    notes TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_members_gym_id ON members(gym_id);
CREATE INDEX IF NOT EXISTS idx_members_phone ON members(phone);
CREATE INDEX IF NOT EXISTS idx_members_full_name ON members(full_name);
CREATE INDEX IF NOT EXISTS idx_members_created_at ON members(created_at);

-- ============================================
-- TABLE: membership_plans
-- ============================================
CREATE TABLE IF NOT EXISTS membership_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gym_id TEXT DEFAULT 'default-gym',
    name TEXT NOT NULL,  -- e.g. Daily, Monthly
    duration_days INT,   -- null for single-day/drop-in
    price NUMERIC(10, 2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_membership_plans_gym_id ON membership_plans(gym_id);

-- ============================================
-- TABLE: memberships (member subscriptions)
-- ============================================
CREATE TABLE IF NOT EXISTS memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    membership_plan_id UUID NOT NULL REFERENCES membership_plans(id) ON DELETE RESTRICT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_memberships_member_id ON memberships(member_id);
CREATE INDEX IF NOT EXISTS idx_memberships_status ON memberships(status);
CREATE INDEX IF NOT EXISTS idx_memberships_end_date ON memberships(end_date);

-- ============================================
-- TABLE: check_ins
-- ============================================
CREATE TABLE IF NOT EXISTS check_ins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    gym_id TEXT DEFAULT 'default-gym',
    membership_id UUID REFERENCES memberships(id) ON DELETE SET NULL,
    check_in_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_check_ins_member_id ON check_ins(member_id);
CREATE INDEX IF NOT EXISTS idx_check_ins_gym_id ON check_ins(gym_id);
CREATE INDEX IF NOT EXISTS idx_check_ins_check_in_at ON check_ins(check_in_at);

-- ============================================
-- SEED DATA: Default Membership Plans
-- ============================================
INSERT INTO membership_plans (gym_id, name, duration_days, price)
VALUES 
    ('default-gym', 'Daily', 1, 60.00),
    ('default-gym', 'Monthly', 30, 750.00),
    ('default-gym', 'Annual', 365, 10000.00)
ON CONFLICT DO NOTHING;

-- ============================================
-- DISABLE RLS for simple single-gym mode
-- ============================================
ALTER TABLE members DISABLE ROW LEVEL SECURITY;
ALTER TABLE membership_plans DISABLE ROW LEVEL SECURITY;
ALTER TABLE memberships DISABLE ROW LEVEL SECURITY;
ALTER TABLE check_ins DISABLE ROW LEVEL SECURITY;
