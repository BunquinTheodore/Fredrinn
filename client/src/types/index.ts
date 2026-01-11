// API Response Types

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  meta?: Record<string, unknown>;
}

// Member Types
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

export interface MemberWithMembership extends Member {
  activeMembership?: {
    id: string;
    planName: string;
    startDate: string;
    endDate: string;
    status: string;
  } | null;
}

// Membership Plan Types
export interface MembershipPlan {
  id: string;
  gym_id: string;
  name: string;
  duration_days: number | null;
  price: number | null;
  created_at: string;
}

// Check-in Types
export interface CheckInResponse {
  id: string;
  member_id: string;
  member_name: string;
  check_in_at: string;
  membership_id: string | null;
  membership_status: 'active' | 'expired' | 'drop-in';
}

export interface CheckInListItem {
  id: string;
  check_in_at: string;
  member_id: string;
  member_name: string;
  membership_plan_name: string | null;
  membership_status: string | null;
  created_by_name: string | null;
}

// Dashboard Types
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

export interface TopMember {
  member_id: string;
  member_name: string;
  check_in_count: number;
}

// Form Types
export interface CreateMemberForm {
  fullName: string;
  email: string;
  phone: string;
  origin: string;
  notes: string;
  initialPlanId: string;
  startDate: string;
}
