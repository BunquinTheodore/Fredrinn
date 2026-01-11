import api from './client';
import { ApiResponse, CheckInResponse, CheckInListItem } from '../types';

// Create a check-in for a member
export async function createCheckIn(memberId: string): Promise<CheckInResponse> {
  const response = await api.post<ApiResponse<CheckInResponse>>('/check-ins', {
    memberId,
  });
  
  if (!response.data.success) {
    throw new Error(response.data.error || 'Failed to check in');
  }
  
  return response.data.data!;
}

// Get check-ins for a specific date
export async function getCheckIns(date: string): Promise<CheckInListItem[]> {
  const response = await api.get<ApiResponse<CheckInListItem[]>>('/check-ins', {
    params: { date },
  });
  
  return response.data.data || [];
}
