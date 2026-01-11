import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeft, Users, DollarSign, Calendar, Phone, Mail, Clock } from 'lucide-react';
import { getDailyMembers } from '../api/statistics';
import { LoadingState } from '../components/LoadingStates';
import { format, parseISO, isToday, isYesterday } from 'date-fns';

export default function RevenueDailyPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['statistics', 'daily-members'],
    queryFn: getDailyMembers,
    refetchInterval: 30000,
  });

  if (isLoading) {
    return <LoadingState message="Loading daily members..." />;
  }

  const formatDateLabel = (dateStr: string) => {
    const date = parseISO(dateStr);
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'EEEE, MMM d');
  };

  // Get sorted dates (most recent first)
  const sortedDates = Object.keys(data?.byDate || {}).sort((a, b) => b.localeCompare(a));

  return (
    <div className="space-y-6">
      {/* Header with Back Button */}
      <div className="flex items-center gap-4">
        <Link
          to="/revenue"
          className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Daily Members</h1>
          <p className="text-gray-500">Walk-in members with daily passes</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-cyan-100 text-sm font-medium">Today's Walk-ins</p>
              <p className="text-4xl font-bold mt-1">{data?.totalToday || 0}</p>
              <p className="text-cyan-200 text-xs mt-2">{format(new Date(), 'EEEE, MMM d')}</p>
            </div>
            <div className="p-3 bg-white/20 rounded-xl">
              <Users className="w-8 h-8" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-sky-500 to-sky-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sky-100 text-sm font-medium">Total (Last 7 Days)</p>
              <p className="text-4xl font-bold mt-1">{data?.totalCount || 0}</p>
              <p className="text-sky-200 text-xs mt-2">Daily pass members</p>
            </div>
            <div className="p-3 bg-white/20 rounded-xl">
              <Calendar className="w-8 h-8" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Total Revenue</p>
              <p className="text-4xl font-bold mt-1">₱{(data?.totalRevenue || 0).toLocaleString()}</p>
              <p className="text-blue-200 text-xs mt-2">From daily passes</p>
            </div>
            <div className="p-3 bg-white/20 rounded-xl">
              <DollarSign className="w-8 h-8" />
            </div>
          </div>
        </div>
      </div>

      {/* Daily Members by Date */}
      {sortedDates.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 shadow-sm border border-gray-100 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Daily Members Yet</h3>
          <p className="text-gray-500">Daily pass members from the last 7 days will appear here.</p>
        </div>
      ) : (
        sortedDates.map((dateStr) => {
          const members = data?.byDate[dateStr] || [];
          const dailyRevenue = members.reduce((sum, m) => sum + m.price, 0);
          
          return (
            <div key={dateStr} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              {/* Date Header */}
              <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-cyan-50 to-sky-50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white rounded-lg shadow-sm">
                    <Calendar className="w-5 h-5 text-cyan-600" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">{formatDateLabel(dateStr)}</h2>
                    <p className="text-sm text-gray-500">{format(parseISO(dateStr), 'MMMM d, yyyy')}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Members</p>
                    <p className="text-lg font-bold text-cyan-600">{members.length}</p>
                  </div>
                  <div className="w-px h-10 bg-gray-200"></div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Revenue</p>
                    <p className="text-lg font-bold text-gray-900">₱{dailyRevenue.toLocaleString()}</p>
                  </div>
                </div>
              </div>

              {/* Members List */}
              <div className="divide-y divide-gray-100">
                {members.map((member) => (
                  <div 
                    key={member.id} 
                    className="px-6 py-4 hover:bg-cyan-50/30 transition-colors flex items-center justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400 to-sky-500 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-cyan-500/20">
                        {member.memberName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{member.memberName}</p>
                        <div className="flex items-center gap-4 mt-1">
                          {member.phone && (
                            <span className="flex items-center gap-1 text-sm text-gray-500">
                              <Phone className="w-3.5 h-3.5" />
                              {member.phone}
                            </span>
                          )}
                          {member.email && (
                            <span className="flex items-center gap-1 text-sm text-gray-500">
                              <Mail className="w-3.5 h-3.5" />
                              {member.email}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-cyan-100 text-cyan-700 text-sm font-medium">
                          <Clock className="w-3.5 h-3.5" />
                          {member.planName}
                        </span>
                      </div>
                      <div className="text-right min-w-[80px]">
                        <p className="text-lg font-bold text-gray-900">₱{member.price.toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
