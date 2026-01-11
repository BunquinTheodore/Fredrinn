import api from './client';
import { ApiResponse, DashboardSummary, CheckInsPerDay, TopMember } from '../types';

// Get dashboard summary stats
export async function getDashboardSummary(range: '7d' | '30d' = '7d'): Promise<DashboardSummary> {
  const response = await api.get<ApiResponse<DashboardSummary>>('/dashboard', {
    params: { type: 'summary', range },
  });
  
  if (!response.data.success) {
    throw new Error(response.data.error || 'Failed to fetch dashboard summary');
  }
  
  return response.data.data!;
}

// Get check-ins per day for charting
export async function getCheckInsPerDay(range: '7d' | '30d' = '30d'): Promise<CheckInsPerDay[]> {
  const response = await api.get<ApiResponse<CheckInsPerDay[]>>('/dashboard', {
    params: { type: 'checkins-per-day', range },
  });
  
  return response.data.data || [];
}

// Get top members by check-ins this month
export async function getTopMembers(): Promise<TopMember[]> {
  const response = await api.get<ApiResponse<TopMember[]>>('/dashboard/top-members');
  return response.data.data || [];
}
