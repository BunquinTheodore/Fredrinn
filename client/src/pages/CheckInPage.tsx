import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, UserCheck, AlertCircle, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { format, parseISO } from 'date-fns';
import { searchMembers } from '../api/members';
import { createCheckIn } from '../api/checkIns';
import { PageHeader, Badge } from '../components/Cards';
import { LoadingSpinner, EmptyState } from '../components/LoadingStates';
import { MemberSearchResult } from '../types';

export default function CheckInPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const queryClient = useQueryClient();

  // Search members query
  const { data: members, isLoading, isFetching } = useQuery({
    queryKey: ['members', 'search', searchTerm],
    queryFn: () => searchMembers(searchTerm),
    enabled: searchTerm.length >= 2,
  });

  // Check-in mutation
  const checkInMutation = useMutation({
    mutationFn: createCheckIn,
    onSuccess: (data) => {
      toast.success(`${data.member_name} checked in successfully!`, {
        icon: '✅',
      });
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['checkIns'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to check in');
    },
  });

  const handleCheckIn = (member: MemberSearchResult) => {
    checkInMutation.mutate(member.id);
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
    <div>
      <PageHeader
        title="Check In"
        description="Search for a member and record their visit"
      />

      {/* Search Box */}
      <div className="card mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name or phone number..."
            className="w-full pl-12 pr-4 py-4 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            autoFocus
          />
          {isFetching && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2">
              <LoadingSpinner size="sm" />
            </div>
          )}
        </div>
        {searchTerm.length > 0 && searchTerm.length < 2 && (
          <p className="text-sm text-gray-500 mt-2">
            Type at least 2 characters to search
          </p>
        )}
      </div>

      {/* Search Results */}
      {searchTerm.length >= 2 && (
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Search Results
          </h2>

          {isLoading ? (
            <div className="py-8">
              <LoadingSpinner className="mx-auto" />
            </div>
          ) : members && members.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {members.map((member) => (
                <MemberRow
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
              icon={<Search className="w-12 h-12" />}
              title="No members found"
              description="Try a different search term"
            />
          )}
        </div>
      )}

      {/* Quick Tips */}
      {searchTerm.length === 0 && (
        <div className="card bg-primary-50 border-primary-100">
          <h3 className="font-semibold text-primary-900 mb-2">Quick Tips</h3>
          <ul className="text-sm text-primary-700 space-y-1">
            <li>• Search by member's name or phone number</li>
            <li>• Click "Check In" to record their visit</li>
            <li>• Members with expired plans can still check in as drop-ins</li>
            <li>• View today's attendance from the Attendance page</li>
          </ul>
        </div>
      )}
    </div>
  );
}

interface MemberRowProps {
  member: MemberSearchResult;
  onCheckIn: (member: MemberSearchResult) => void;
  isLoading: boolean;
  getMembershipBadge: (status: string) => JSX.Element;
}

function MemberRow({ member, onCheckIn, isLoading, getMembershipBadge }: MemberRowProps) {
  return (
    <div className="flex items-center justify-between py-4 hover:bg-gray-50 -mx-4 px-4 rounded-lg transition-colors">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
            <span className="text-primary-700 font-semibold">
              {member.full_name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <h3 className="font-medium text-gray-900 truncate">
              {member.full_name}
            </h3>
            <p className="text-sm text-gray-500 truncate">{member.phone}</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4 ml-4">
        {/* Membership Status */}
        <div className="text-right hidden sm:block">
          <div className="mb-1">
            {getMembershipBadge(member.membership_status)}
          </div>
          {member.membership_end_date && (
            <p className="text-xs text-gray-500">
              {member.membership_status === 'active' ? 'Expires' : 'Expired'}:{' '}
              {format(parseISO(member.membership_end_date), 'MMM d, yyyy')}
            </p>
          )}
          {member.membership_plan_name && (
            <p className="text-xs text-gray-400">{member.membership_plan_name}</p>
          )}
        </div>

        {/* Last Check-in */}
        {member.last_check_in && (
          <div className="text-right hidden md:block">
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <Clock className="w-3 h-3" />
              <span>Last visit</span>
            </div>
            <p className="text-xs text-gray-500">
              {format(parseISO(member.last_check_in), 'MMM d, h:mm a')}
            </p>
          </div>
        )}

        {/* Check In Button */}
        <button
          onClick={() => onCheckIn(member)}
          disabled={isLoading}
          className={`btn flex items-center gap-2 ${
            member.membership_status === 'active'
              ? 'btn-success'
              : 'btn-secondary'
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

      {/* Warning for expired membership */}
      {member.membership_status === 'expired' && (
        <div className="absolute -bottom-1 left-16 flex items-center gap-1 text-xs text-orange-600">
          <AlertCircle className="w-3 h-3" />
          <span>Expired - will check in as drop-in</span>
        </div>
      )}
    </div>
  );
}
