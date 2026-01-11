import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Clock, User, Tag } from 'lucide-react';
import { format, parseISO, isToday } from 'date-fns';
import { getCheckIns } from '../api/checkIns';
import { PageHeader, Badge } from '../components/Cards';
import { LoadingState, ErrorState, EmptyState } from '../components/LoadingStates';
import { CheckInListItem } from '../types';

export default function AttendancePage() {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Fetch check-ins for selected date
  const { data: checkIns, isLoading, error, refetch } = useQuery({
    queryKey: ['checkIns', selectedDate],
    queryFn: () => getCheckIns(selectedDate),
  });

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedDate(e.target.value);
  };

  const getMembershipBadge = (status: string | null) => {
    switch (status) {
      case 'active':
        return <Badge variant="success">Active</Badge>;
      case 'expired':
        return <Badge variant="error">Expired</Badge>;
      default:
        return <Badge variant="warning">Drop-in</Badge>;
    }
  };

  const dateDisplay = isToday(parseISO(selectedDate))
    ? 'Today'
    : format(parseISO(selectedDate), 'EEEE, MMMM d, yyyy');

  return (
    <div>
      <PageHeader
        title="Daily Attendance"
        description={`Viewing check-ins for ${dateDisplay}`}
      />

      {/* Date Selector */}
      <div className="card mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <Calendar className="w-5 h-5 text-gray-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={handleDateChange}
              className="input max-w-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedDate(format(new Date(), 'yyyy-MM-dd'))}
              className={`btn-secondary text-sm ${
                isToday(parseISO(selectedDate)) ? 'bg-primary-100 text-primary-700' : ''
              }`}
            >
              Today
            </button>
          </div>

          {/* Stats */}
          <div className="sm:ml-auto flex items-center gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">
                {checkIns?.length || 0}
              </p>
              <p className="text-xs text-gray-500">Total Check-ins</p>
            </div>
          </div>
        </div>
      </div>

      {/* Check-ins List */}
      {isLoading ? (
        <LoadingState message="Loading attendance..." />
      ) : error ? (
        <ErrorState
          message="Failed to load attendance data"
          onRetry={() => refetch()}
        />
      ) : checkIns && checkIns.length > 0 ? (
        <div className="card">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                    Time
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                    Member
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 hidden sm:table-cell">
                    Plan
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 hidden md:table-cell">
                    Status
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 hidden lg:table-cell">
                    Checked by
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {checkIns.map((checkIn) => (
                  <CheckInRow
                    key={checkIn.id}
                    checkIn={checkIn}
                    getMembershipBadge={getMembershipBadge}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={<Calendar className="w-12 h-12" />}
            title="No check-ins yet"
            description={
              isToday(parseISO(selectedDate))
                ? 'No members have checked in today'
                : `No check-ins recorded for ${format(parseISO(selectedDate), 'MMMM d, yyyy')}`
            }
          />
        </div>
      )}
    </div>
  );
}

interface CheckInRowProps {
  checkIn: CheckInListItem;
  getMembershipBadge: (status: string | null) => JSX.Element;
}

function CheckInRow({ checkIn, getMembershipBadge }: CheckInRowProps) {
  const checkInTime = format(parseISO(checkIn.check_in_at), 'h:mm a');

  return (
    <tr className="hover:bg-gray-50">
      <td className="py-4 px-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-gray-400" />
          <span className="font-medium text-gray-900">{checkInTime}</span>
        </div>
      </td>
      <td className="py-4 px-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
            <span className="text-primary-700 text-sm font-medium">
              {checkIn.member_name.charAt(0).toUpperCase()}
            </span>
          </div>
          <span className="font-medium text-gray-900">{checkIn.member_name}</span>
        </div>
      </td>
      <td className="py-4 px-4 hidden sm:table-cell">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-gray-400" />
          <span className="text-gray-600">
            {checkIn.membership_plan_name || 'N/A'}
          </span>
        </div>
      </td>
      <td className="py-4 px-4 hidden md:table-cell">
        {getMembershipBadge(checkIn.membership_status)}
      </td>
      <td className="py-4 px-4 hidden lg:table-cell">
        <div className="flex items-center gap-2">
          <User className="w-4 h-4 text-gray-400" />
          <span className="text-gray-600">
            {checkIn.created_by_name || 'Kiosk'}
          </span>
        </div>
      </td>
    </tr>
  );
}
