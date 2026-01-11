// Shared TypeScript types for the Gym Management System

// ============================================
// Database Entity Types
// ============================================

export interface Gym {
  id: string;
  name: string;
  address: string | null;
  created_at: string;
}

export interface User {
  id: string;
  gym_id: string;
  role: 'owner' | 'staff';
  full_name: string;
  created_at: string;
}

export interface Member {
  id: string;
  gym_id: string;
  full_name: string;
  email: string | null;
  phone: string;
  origin: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
}

export interface MembershipPlan {
  id: string;
  gym_id: string;
  name: string;
  duration_days: number | null;
  price: number | null;
  created_at: string;
}

export interface Membership {
  id: string;
  member_id: string;
  membership_plan_id: string;
  start_date: string;
  end_date: string;
  status: 'active' | 'expired' | 'cancelled';
  created_at: string;
}

export interface CheckIn {
  id: string;
  member_id: string;
  gym_id: string;
  membership_id: string | null;
  check_in_at: string;
  created_by: string | null;
}

export interface MemberQRCode {
  member_id: string;
  qr_token: string;
  created_at: string;
}

// ============================================
// API Request/Response Types
// ============================================

// Member Registration
export interface CreateMemberRequest {
  fullName: string;
  email?: string | null;
  phone: string;
  origin?: string | null;
  notes?: string | null;
  initialPlanId?: string;
  startDate?: string; // ISO date string
}

export interface MemberWithMembership extends Member {
  activeMembership?: {
    id: string;
    planName: string;
    startDate: string;
    endDate: string;
    status: string;
  } | null;
}

// Member Search
export interface MemberSearchResult {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  is_active: boolean;
  membership_status: 'active' | 'expired' | 'none';
  membership_plan_name: string | null;
  membership_end_date: string | null;
  last_check_in: string | null;
}

// Check-in
export interface CreateCheckInRequest {
  memberId: string;
}

export interface CheckInResponse {
  id: string;
  member_id: string;
  member_name: string;
  check_in_at: string;
  membership_id: string | null;
  membership_status: 'active' | 'expired' | 'drop-in';
}

// Check-in List
export interface CheckInListItem {
  id: string;
  check_in_at: string;
  member_id: string;
  member_name: string;
  membership_plan_name: string | null;
  membership_status: string | null;
  created_by_name: string | null;
}

// Dashboard
export interface DashboardSummary {
  activeMembersCount: number;
  checkInsToday: number;
  newMembersLastXDays: number;
  rangeDays: number;
}

export interface CheckInsPerDay {
  date: string;
  count: number;
}

// API Response wrapper
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Request context (from middleware)
export interface RequestContext {
  userId: string;
  gymId: string;
  role: 'owner' | 'staff';
}
