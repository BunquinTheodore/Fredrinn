import api from './client';
import { 
  ApiResponse, 
  MemberSearchResult, 
  MemberWithMembership, 
  CreateMemberForm 
} from '../types';

// Search members by name or phone
export async function searchMembers(search: string): Promise<MemberSearchResult[]> {
  const response = await api.get<ApiResponse<MemberSearchResult[]>>('/members', {
    params: { search },
  });
  return response.data.data || [];
}

// Create a new member
export async function createMember(data: Partial<CreateMemberForm>): Promise<MemberWithMembership> {
  const response = await api.post<ApiResponse<MemberWithMembership>>('/members', {
    fullName: data.fullName,
    email: data.email || null,
    phone: data.phone,
    origin: data.origin || null,
    notes: data.notes || null,
    initialPlanId: data.initialPlanId || undefined,
    startDate: data.startDate || undefined,
  });
  
  if (!response.data.success) {
    throw new Error(response.data.error || 'Failed to create member');
  }
  
  return response.data.data!;
}

// Get member by ID
export async function getMember(id: string): Promise<MemberWithMembership> {
  const response = await api.get<ApiResponse<MemberWithMembership>>('/members', {
    params: { id },
  });
  
  if (!response.data.success) {
    throw new Error(response.data.error || 'Failed to fetch member');
  }
  
  return response.data.data!;
}
