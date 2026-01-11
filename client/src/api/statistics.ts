import api from './client';

export interface MembersByPlan {
  category: string;
  planName: string;
  memberCount: number;
  totalRevenue: number;
}

export interface RevenueStats {
  dailyRevenue: number;
  weeklyRevenue: number;
  monthlyRevenue: number;
  totalRevenue: number;
  period: {
    today: string;
    weekStart: string;
    monthStart: string;
  };
}

export interface PlanDistribution {
  name: string;
  count: number;
  percentage: number;
}

export interface CheckInPatterns {
  byDayOfWeek: { day: string; dayIndex: number; count: number }[];
  byHour: { hour: number; hourLabel: string; count: number }[];
  insights: {
    peakDay: string;
    peakDayCount: number;
    slowestDay: string;
    slowestDayCount: number;
    peakHour: string;
    peakHourCount: number;
  };
}

export interface MembershipTrend {
  month: string;
  monthLabel: string;
  newMemberships: number;
  revenue: number;
}

export interface MembershipTrends {
  trends: MembershipTrend[];
  growthRate: number;
}

export interface RetentionStats {
  totalMembers: number;
  activeMembers: number;
  inactiveMembers: number;
  retentionRate: number;
}

export async function getMembersByPlan(): Promise<MembersByPlan[]> {
  const response = await api.get('/statistics/members-by-plan');
  return response.data.data;
}

export async function getPlanDistribution(): Promise<{ data: PlanDistribution[]; totalActiveMembers: number }> {
  const response = await api.get('/statistics', {
    params: { type: 'membership-distribution' }
  });
  
  // Transform the data to match expected format
  const distributionData = response.data.data || [];
  const totalActiveMembers = distributionData.reduce((sum: number, item: any) => sum + item.value, 0);
  
  const planDistribution = distributionData.map((item: any) => ({
    name: item.name,
    count: item.value,
    percentage: totalActiveMembers > 0 ? (item.value / totalActiveMembers) * 100 : 0
  }));
  
  return { data: planDistribution, totalActiveMembers };
}

export async function getRevenueStats(): Promise<RevenueStats> {
  // For now, return mock data since we need to implement revenue tracking
  const today = new Date();
  const period = {
    today: today.toISOString().split('T')[0],
    weekStart: new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay()).toISOString().split('T')[0],
    monthStart: new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0]
  };
  
  return {
    dailyRevenue: 0,
    weeklyRevenue: 0,
    monthlyRevenue: 0,
    totalRevenue: 0,
    period
  };
}

export async function getCheckInPatterns(): Promise<CheckInPatterns> {
  const response = await api.get('/statistics/check-in-patterns');
  return response.data.data;
}

export async function getMembershipTrends(): Promise<MembershipTrends> {
  const response = await api.get('/statistics/membership-trends');
  return response.data.data;
}

export async function getRetentionStats(): Promise<RetentionStats> {
  const response = await api.get('/statistics/retention');
  return response.data.data;
}

export interface RevenueDetailedToday {
  date: string;
  revenue: number;
  dailyPasses: number;
  monthlyPasses: number;
  annualPasses: number;
}

export interface RevenueWeeklyData {
  weekLabel: string;
  weekStart: string;
  weekEnd: string;
  revenue: number;
  dailyCount: number;
  monthlyCount: number;
  annualCount: number;
}

export interface RevenueMonthlyData {
  monthLabel: string;
  month: string;
  revenue: number;
  dailyCount: number;
  monthlyCount: number;
  annualCount: number;
}

export interface RevenueDetailed {
  today: RevenueDetailedToday;
  weekly: RevenueWeeklyData[];
  monthly: RevenueMonthlyData[];
}

export async function getRevenueDetailed(): Promise<RevenueDetailed> {
  const response = await api.get('/statistics/revenue-detailed');
  return response.data.data;
}

export interface DailyMember {
  id: string;
  memberName: string;
  phone: string;
  email: string;
  planName: string;
  price: number;
  date: string;
  startDate: string;
  endDate: string;
}

export interface DailyMembersResponse {
  members: DailyMember[];
  byDate: Record<string, DailyMember[]>;
  totalCount: number;
  totalToday: number;
  totalRevenue: number;
}

export async function getDailyMembers(): Promise<DailyMembersResponse> {
  const response = await api.get('/statistics/daily-members');
  return response.data.data;
}
