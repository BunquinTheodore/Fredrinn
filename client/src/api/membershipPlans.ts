import api from './client';
import { ApiResponse, MembershipPlan } from '../types';

// Get all membership plans
export async function getMembershipPlans(): Promise<MembershipPlan[]> {
  const response = await api.get<ApiResponse<MembershipPlan[]>>('/membership-plans');
  return response.data.data || [];
}

// Create a new membership plan
export async function createMembershipPlan(data: {
  name: string;
  durationDays?: number;
  price?: number;
}): Promise<MembershipPlan> {
  const response = await api.post<ApiResponse<MembershipPlan>>('/membership-plans', data);
  
  if (!response.data.success) {
    throw new Error(response.data.error || 'Failed to create plan');
  }
  
  return response.data.data!;
}
