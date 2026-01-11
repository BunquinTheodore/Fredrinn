import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Search, 
  UserCheck, 
  UserPlus, 
  AlertCircle, 
  Clock, 
  Check,
  Users,
  Phone,
  Mail,
  Calendar,
  CreditCard
} from 'lucide-react';
import toast from 'react-hot-toast';
import { format, parseISO } from 'date-fns';
import { searchMembers, createMember } from '../api/members';
import { createCheckIn } from '../api/checkIns';
import { getMembershipPlans } from '../api/membershipPlans';
import { Badge } from '../components/Cards';
import { LoadingSpinner, EmptyState } from '../components/LoadingStates';
import { MemberSearchResult, CreateMemberForm, MemberWithMembership } from '../types';

const initialFormState: CreateMemberForm = {
  fullName: '',
  email: '',
  phone: '',
  origin: '',
  notes: '',
  initialPlanId: '',
  startDate: format(new Date(), 'yyyy-MM-dd'),
};

export default function ManagePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [form, setForm] = useState<CreateMemberForm>(initialFormState);
  const [createdMember, setCreatedMember] = useState<MemberWithMembership | null>(null);
  const queryClient = useQueryClient();

  // Search members query
  const { data: members, isLoading: searchLoading, isFetching } = useQuery({
    queryKey: ['members', 'search', searchTerm],
    queryFn: () => searchMembers(searchTerm),
    enabled: searchTerm.length >= 2,
  });

  // Fetch membership plans
  const { data: plans } = useQuery({
    queryKey: ['membershipPlans'],
    queryFn: getMembershipPlans,
  });

  // Check-in mutation
  const checkInMutation = useMutation({
    mutationFn: createCheckIn,
    onSuccess: (data) => {
      toast.success(`${data.member_name} checked in!`, { icon: '✅' });
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['checkIns'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to check in');
    },
  });

  // Create member mutation
  const createMemberMutation = useMutation({
    mutationFn: createMember,
    onSuccess: (data) => {
      toast.success('Member registered!', { icon: '🎉' });
      setCreatedMember(data);
      queryClient.invalidateQueries({ queryKey: ['members'] });
      // Clear search to show new member
      setSearchTerm(data.full_name);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to register');
    },
  });

  const handleCheckIn = (member: MemberSearchResult) => {
    checkInMutation.mutate(member.id);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      toast.error('Full name is required');
      return;
    }
    if (!form.phone.trim()) {
      toast.error('Phone number is required');
      return;
    }
    createMemberMutation.mutate(form);
  };

  const resetForm = () => {
    setForm(initialFormState);
    setCreatedMember(null);
  };

  const handleCheckInNewMember = () => {
    if (createdMember) {
      checkInMutation.mutate(createdMember.id);
      resetForm();
    }
  };

  const getMembershipBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge variant="success">Active</Badge>;
      case 'expired':
        return <Badge variant="error">Expired</Badge>;
      default:
        return <Badge variant="default">No Plan</Badge>;
    }
  };

  return (
    <div className="h-full">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Member Management</h1>
        <p className="text-gray-500 mt-1">Check in existing members or register new ones</p>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-200px)]">
        
        {/* LEFT COLUMN: Check In */}
        <div className="flex flex-col bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {/* Column Header */}
          <div className="bg-gradient-to-r from-cyan-500 to-cyan-600 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg">
                <UserCheck className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Check In</h2>
                <p className="text-cyan-100 text-sm">Search and check in members</p>
              </div>
            </div>
          </div>

          {/* Search Box */}
          <div className="p-4 border-b border-gray-100">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name or phone..."
                className="w-full pl-12 pr-4 py-3 text-base border border-gray-200 rounded-xl focus:ring-2 focus:ring-cyan-500 focus:border-transparent bg-gray-50 transition-all"
                autoFocus
              />
              {isFetching && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2">
                  <LoadingSpinner size="sm" />
                </div>
              )}
            </div>
            {searchTerm.length > 0 && searchTerm.length < 2 && (
              <p className="text-xs text-gray-400 mt-2 ml-1">Type at least 2 characters</p>
            )}
          </div>

          {/* Search Results */}
          <div className="flex-1 overflow-y-auto p-4">
            {searchTerm.length >= 2 ? (
              searchLoading ? (
                <div className="flex items-center justify-center py-12">
                  <LoadingSpinner />
                </div>
              ) : members && members.length > 0 ? (
                <div className="space-y-2">
                  {members.map((member) => (
                    <MemberCard
                      key={member.id}
                      member={member}
                      onCheckIn={handleCheckIn}
                      isLoading={checkInMutation.isPending && checkInMutation.variables === member.id}
                      getMembershipBadge={getMembershipBadge}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<Search className="w-10 h-10" />}
                  title="No members found"
                  description="Try a different search or register a new member"
                />
              )
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <div className="w-16 h-16 bg-cyan-100 rounded-full flex items-center justify-center mb-4">
                  <Search className="w-8 h-8 text-cyan-600" />
                </div>
                <h3 className="font-medium text-gray-900 mb-1">Search for Members</h3>
                <p className="text-sm text-gray-500 max-w-[200px]">
                  Enter a name or phone number to find and check in members
                </p>
              </div>
            )}
          </div>

          {/* Quick Stats Footer */}
          <div className="px-4 py-3 bg-gray-50 border-t border-gray-100">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">
                {members?.length || 0} member{(members?.length || 0) !== 1 ? 's' : ''} found
              </span>
              <span className="text-cyan-600 font-medium">
                {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Register */}
        <div className="flex flex-col bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {/* Column Header */}
          <div className="bg-gradient-to-r from-sky-500 to-blue-600 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg">
                <UserPlus className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Register New Member</h2>
                <p className="text-sky-100 text-sm">Add a new member to your gym</p>
              </div>
            </div>
          </div>

          {/* Form Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {createdMember ? (
              // Success State
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4 animate-pulse">
                  <Check className="w-10 h-10 text-green-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {createdMember.full_name}
                </h3>
                <p className="text-gray-500 mb-4">Successfully registered!</p>
                
                {createdMember.activeMembership && (
                  <div className="bg-sky-50 rounded-xl p-4 mb-6 w-full max-w-xs">
                    <p className="text-sm font-medium text-sky-700">
                      {createdMember.activeMembership.planName}
                    </p>
                    <p className="text-xs text-sky-600 mt-1">
                      {createdMember.activeMembership.startDate} → {createdMember.activeMembership.endDate}
                    </p>
                  </div>
                )}

                <div className="flex gap-3 w-full max-w-xs">
                  <button
                    onClick={handleCheckInNewMember}
                    disabled={checkInMutation.isPending}
                    className="flex-1 btn bg-green-500 hover:bg-green-600 text-white flex items-center justify-center gap-2"
                  >
                    {checkInMutation.isPending ? (
                      <LoadingSpinner size="sm" />
                    ) : (
                      <>
                        <UserCheck className="w-4 h-4" />
                        Check In
                      </>
                    )}
                  </button>
                  <button
                    onClick={resetForm}
                    className="flex-1 btn-secondary"
                  >
                    Add Another
                  </button>
                </div>
              </div>
            ) : (
              // Registration Form
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Full Name */}
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                    <Users className="w-4 h-4 text-gray-400" />
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    value={form.fullName}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-transparent bg-gray-50 transition-all"
                    placeholder="John Doe"
                    required
                  />
                </div>

                {/* Phone & Email Row */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                      <Phone className="w-4 h-4 text-gray-400" />
                      Phone <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-transparent bg-gray-50 transition-all"
                      placeholder="(555) 000-0000"
                      required
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                      <Mail className="w-4 h-4 text-gray-400" />
                      Email
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-transparent bg-gray-50 transition-all"
                      placeholder="john@email.com"
                    />
                  </div>
                </div>

                {/* Plan & Start Date Row */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                      <CreditCard className="w-4 h-4 text-gray-400" />
                      Membership Plan
                    </label>
                    <select
                      name="initialPlanId"
                      value={form.initialPlanId}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-transparent bg-gray-50 transition-all"
                    >
                      <option value="">No plan</option>
                      {plans
                        ?.filter((plan) => {
                          // Only show Daily, Monthly, Annual plans
                          const days = plan.duration_days || 0;
                          return days <= 1 || (days > 7 && days <= 31) || days > 100;
                        })
                        .map((plan) => (
                          <option key={plan.id} value={plan.id}>
                            {plan.name} - ₱{(plan.price || 0).toLocaleString()}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      Start Date
                    </label>
                    <input
                      type="date"
                      name="startDate"
                      value={form.startDate}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-transparent bg-gray-50 transition-all"
                    />
                  </div>
                </div>

                {/* Submit Buttons */}
                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={createMemberMutation.isPending}
                    className="flex-1 btn bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white flex items-center justify-center gap-2 py-3 rounded-xl font-medium shadow-lg shadow-sky-500/25 transition-all"
                  >
                    {createMemberMutation.isPending ? (
                      <LoadingSpinner size="sm" />
                    ) : (
                      <>
                        <UserPlus className="w-5 h-5" />
                        Register Member
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="btn-secondary px-6"
                  >
                    Clear
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Member Card Component for Check-In Results
interface MemberCardProps {
  member: MemberSearchResult;
  onCheckIn: (member: MemberSearchResult) => void;
  isLoading: boolean;
  getMembershipBadge: (status: string) => JSX.Element;
}

function MemberCard({ member, onCheckIn, isLoading, getMembershipBadge }: MemberCardProps) {
  return (
    <div className="relative bg-gray-50 hover:bg-cyan-50 rounded-xl p-4 transition-all border border-gray-100 hover:border-cyan-200 group">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-cyan-500/20">
            <span className="text-white font-bold text-lg">
              {member.full_name.charAt(0).toUpperCase()}
            </span>
          </div>
          
          {/* Info */}
          <div>
            <h3 className="font-semibold text-gray-900">{member.full_name}</h3>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Phone className="w-3 h-3" />
              <span>{member.phone}</span>
            </div>
          </div>
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-3">
          {/* Status & Info */}
          <div className="text-right hidden sm:block">
            <div className="mb-1">{getMembershipBadge(member.membership_status)}</div>
            {member.last_check_in && (
              <div className="flex items-center gap-1 text-xs text-gray-400">
                <Clock className="w-3 h-3" />
                <span>{format(parseISO(member.last_check_in), 'MMM d, h:mm a')}</span>
              </div>
            )}
          </div>

          {/* Check In Button */}
          <button
            onClick={() => onCheckIn(member)}
            disabled={isLoading}
            className={`btn flex items-center gap-2 shadow-lg transition-all ${
              member.membership_status === 'active'
                ? 'bg-green-500 hover:bg-green-600 text-white shadow-green-500/25'
                : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
            }`}
          >
            {isLoading ? (
              <LoadingSpinner size="sm" />
            ) : (
              <>
                <UserCheck className="w-4 h-4" />
                <span>Check In</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Expired Warning */}
      {member.membership_status === 'expired' && (
        <div className="flex items-center gap-1 mt-2 text-xs text-orange-600 bg-orange-50 rounded-lg px-3 py-1.5">
          <AlertCircle className="w-3 h-3" />
          <span>Membership expired - will check in as drop-in</span>
        </div>
      )}
    </div>
  );
}
