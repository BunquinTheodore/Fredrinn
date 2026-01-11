-- Gym Member Management System - Database Schema
-- Optimized for Supabase (Postgres)

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLE: gyms
-- ============================================
CREATE TABLE gyms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    address TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_gyms_name ON gyms(name);

-- ============================================
-- TABLE: users (app users / staff / owner)
-- Links to Supabase auth.users
-- ============================================
CREATE TABLE users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    gym_id UUID NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('owner', 'staff')),
    full_name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_users_gym_id ON users(gym_id);

-- ============================================
-- TABLE: members (gym members)
-- ============================================
CREATE TABLE members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gym_id UUID NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT,
    phone TEXT NOT NULL,
    origin TEXT,  -- "where they are from"
    notes TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_members_gym_id ON members(gym_id);
CREATE INDEX idx_members_phone ON members(phone);
CREATE INDEX idx_members_full_name ON members(full_name);
CREATE INDEX idx_members_created_at ON members(created_at);

-- ============================================
-- TABLE: membership_plans
-- ============================================
CREATE TABLE membership_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gym_id UUID NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    name TEXT NOT NULL,  -- e.g. Daily, Monthly
    duration_days INT,   -- null for single-day/drop-in
    price NUMERIC(10, 2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_membership_plans_gym_id ON membership_plans(gym_id);

-- ============================================
-- TABLE: memberships (member subscriptions)
-- ============================================
CREATE TABLE memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    membership_plan_id UUID NOT NULL REFERENCES membership_plans(id) ON DELETE RESTRICT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_memberships_member_id ON memberships(member_id);
CREATE INDEX idx_memberships_status ON memberships(status);
CREATE INDEX idx_memberships_end_date ON memberships(end_date);

-- ============================================
-- TABLE: check_ins
-- ============================================
CREATE TABLE check_ins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    gym_id UUID NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    membership_id UUID REFERENCES memberships(id) ON DELETE SET NULL,
    check_in_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_check_ins_member_id ON check_ins(member_id);
CREATE INDEX idx_check_ins_gym_id ON check_ins(gym_id);
CREATE INDEX idx_check_ins_check_in_at ON check_ins(check_in_at);

-- ============================================
-- TABLE: member_qr_codes (optional, for Phase 2)
-- ============================================
CREATE TABLE member_qr_codes (
    member_id UUID PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
    qr_token TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE gyms ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_qr_codes ENABLE ROW LEVEL SECURITY;

-- Helper function to get current user's gym_id
CREATE OR REPLACE FUNCTION get_user_gym_id()
RETURNS UUID AS $$
    SELECT gym_id FROM users WHERE id = auth.uid();
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- GYMS: Users can only see their own gym
CREATE POLICY "Users can view their own gym"
    ON gyms FOR SELECT
    USING (id = get_user_gym_id());

-- USERS: Users can only see users in their gym
CREATE POLICY "Users can view users in their gym"
    ON users FOR SELECT
    USING (gym_id = get_user_gym_id());

-- MEMBERS: Users can CRUD members in their gym
CREATE POLICY "Users can view members in their gym"
    ON members FOR SELECT
    USING (gym_id = get_user_gym_id());

CREATE POLICY "Users can insert members in their gym"
    ON members FOR INSERT
    WITH CHECK (gym_id = get_user_gym_id());

CREATE POLICY "Users can update members in their gym"
    ON members FOR UPDATE
    USING (gym_id = get_user_gym_id());

-- MEMBERSHIP_PLANS: Users can view/manage plans in their gym
CREATE POLICY "Users can view plans in their gym"
    ON membership_plans FOR SELECT
    USING (gym_id = get_user_gym_id());

CREATE POLICY "Owners can manage plans"
    ON membership_plans FOR ALL
    USING (
        gym_id = get_user_gym_id() 
        AND EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'owner')
    );

-- MEMBERSHIPS: Users can view memberships for members in their gym
CREATE POLICY "Users can view memberships in their gym"
    ON memberships FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM members 
            WHERE members.id = memberships.member_id 
            AND members.gym_id = get_user_gym_id()
        )
    );

CREATE POLICY "Users can insert memberships in their gym"
    ON memberships FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM members 
            WHERE members.id = memberships.member_id 
            AND members.gym_id = get_user_gym_id()
        )
    );

-- CHECK_INS: Users can view/insert check-ins in their gym
CREATE POLICY "Users can view check-ins in their gym"
    ON check_ins FOR SELECT
    USING (gym_id = get_user_gym_id());

CREATE POLICY "Users can insert check-ins in their gym"
    ON check_ins FOR INSERT
    WITH CHECK (gym_id = get_user_gym_id());

-- MEMBER_QR_CODES: Users can view QR codes for members in their gym
CREATE POLICY "Users can view QR codes in their gym"
    ON member_qr_codes FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM members 
            WHERE members.id = member_qr_codes.member_id 
            AND members.gym_id = get_user_gym_id()
        )
    );

-- ============================================
-- SEED DATA (for testing)
-- ============================================
-- Insert a test gym
INSERT INTO gyms (id, name, address) VALUES 
    ('11111111-1111-1111-1111-111111111111', 'FitLife Gym', '123 Main Street, City');

-- Note: Users are created via Supabase Auth, then linked to this table
-- The dev user is simulated in the backend middleware (no DB entry needed)

-- Insert default membership plans (Daily, Monthly, Annual only)
INSERT INTO membership_plans (gym_id, name, duration_days, price) VALUES
    ('11111111-1111-1111-1111-111111111111', 'Daily Pass', 1, 60.00),
    ('11111111-1111-1111-1111-111111111111', 'Monthly Pass', 30, 750.00),
    ('11111111-1111-1111-1111-111111111111', 'Annual Pass', 365, 10000.00);
