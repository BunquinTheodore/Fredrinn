import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Check, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { createMember } from '../api/members';
import { createCheckIn } from '../api/checkIns';
import { getMembershipPlans } from '../api/membershipPlans';
import { PageHeader } from '../components/Cards';
import { LoadingSpinner, LoadingState, ErrorState } from '../components/LoadingStates';
import { CreateMemberForm, MemberWithMembership } from '../types';

const initialFormState: CreateMemberForm = {
  fullName: '',
  email: '',
  phone: '',
  origin: '',
  notes: '',
  initialPlanId: '',
  startDate: format(new Date(), 'yyyy-MM-dd'),
};

export default function MemberRegistrationPage() {
  const [form, setForm] = useState<CreateMemberForm>(initialFormState);
  const [createdMember, setCreatedMember] = useState<MemberWithMembership | null>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Fetch membership plans
  const { data: plans, isLoading: plansLoading, error: plansError, refetch } = useQuery({
    queryKey: ['membershipPlans'],
    queryFn: getMembershipPlans,
  });

  // Create member mutation
  const createMemberMutation = useMutation({
    mutationFn: createMember,
    onSuccess: (data) => {
      toast.success('Member registered successfully!');
      setCreatedMember(data);
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to register member');
    },
  });

  // Check-in mutation
  const checkInMutation = useMutation({
    mutationFn: createCheckIn,
    onSuccess: () => {
      toast.success('Member checked in successfully!');
      resetForm();
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to check in');
    },
  });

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

  const handleCheckInNow = () => {
    if (createdMember) {
      checkInMutation.mutate(createdMember.id);
    }
  };

  const resetForm = () => {
    setForm(initialFormState);
    setCreatedMember(null);
  };

  if (plansLoading) {
    return <LoadingState message="Loading registration form..." />;
  }

  if (plansError) {
    return (
      <ErrorState
        message="Failed to load membership plans"
        onRetry={() => refetch()}
      />
    );
  }

  // Success state after member creation
  if (createdMember) {
    return (
      <div className="max-w-lg mx-auto">
        <div className="card text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-green-600" />
          </div>
          
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Member Registered!
          </h2>
          
          <p className="text-gray-600 mb-6">
            {createdMember.full_name} has been successfully registered.
          </p>

          {createdMember.activeMembership && (
            <div className="bg-primary-50 rounded-lg p-4 mb-6">
              <p className="text-sm text-primary-700">
                <strong>{createdMember.activeMembership.planName}</strong>
                <br />
                Valid: {createdMember.activeMembership.startDate} to{' '}
                {createdMember.activeMembership.endDate}
              </p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleCheckInNow}
              disabled={checkInMutation.isPending}
              className="btn-success flex-1 flex items-center justify-center gap-2"
            >
              {checkInMutation.isPending ? (
                <LoadingSpinner size="sm" />
              ) : (
                <>
                  <Users className="w-4 h-4" />
                  Check In Now
                </>
              )}
            </button>
            
            <button onClick={resetForm} className="btn-secondary flex-1">
              Register Another
            </button>
            
            <button
              onClick={() => navigate('/check-in')}
              className="btn-secondary flex-1"
            >
              Back to Check In
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Register New Member"
        description="Add a new member to the gym"
      />

      <div className="max-w-2xl">
        <form onSubmit={handleSubmit} className="card">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Full Name */}
            <div className="md:col-span-2">
              <label htmlFor="fullName" className="label">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="fullName"
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                className="input"
                placeholder="John Doe"
                required
              />
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="label">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                className="input"
                placeholder="+1 (555) 000-0000"
                required
              />
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="label">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                className="input"
                placeholder="john@example.com"
              />
            </div>

            {/* Origin */}
            <div>
              <label htmlFor="origin" className="label">
                Where are they from?
              </label>
              <input
                type="text"
                id="origin"
                name="origin"
                value={form.origin}
                onChange={handleChange}
                className="input"
                placeholder="Referral, Walk-in, Online..."
              />
            </div>

            {/* Membership Plan */}
            <div>
              <label htmlFor="initialPlanId" className="label">
                Membership Plan
              </label>
              <select
                id="initialPlanId"
                name="initialPlanId"
                value={form.initialPlanId}
                onChange={handleChange}
                className="input"
              >
                <option value="">Select a plan (optional)</option>
                {plans?.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name}
                    {plan.duration_days && ` (${plan.duration_days} days)`}
                    {plan.price && ` - $${plan.price}`}
                  </option>
                ))}
              </select>
            </div>

            {/* Start Date */}
            {form.initialPlanId && (
              <div>
                <label htmlFor="startDate" className="label">
                  Start Date
                </label>
                <input
                  type="date"
                  id="startDate"
                  name="startDate"
                  value={form.startDate}
                  onChange={handleChange}
                  className="input"
                />
              </div>
            )}

            {/* Notes */}
            <div className="md:col-span-2">
              <label htmlFor="notes" className="label">
                Notes
              </label>
              <textarea
                id="notes"
                name="notes"
                value={form.notes}
                onChange={handleChange}
                rows={3}
                className="input"
                placeholder="Any additional notes about the member..."
              />
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex gap-3 mt-6 pt-6 border-t">
            <button
              type="submit"
              disabled={createMemberMutation.isPending}
              className="btn-primary flex items-center gap-2"
            >
              {createMemberMutation.isPending ? (
                <LoadingSpinner size="sm" />
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Register Member
                </>
              )}
            </button>
            
            <button
              type="button"
              onClick={resetForm}
              className="btn-secondary"
            >
              Clear Form
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
