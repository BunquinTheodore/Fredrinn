import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users, UserCheck, UserPlus, Trophy, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { getDashboardSummary, getCheckInsPerDay, getTopMembers } from '../api/dashboard';
import { getMembersByPlan } from '../api/statistics';
import { PageHeader, StatCard } from '../components/Cards';
import { LoadingState, ErrorState } from '../components/LoadingStates';

type RangeOption = '7d' | '30d';

export default function DashboardPage() {
  const [range, setRange] = useState<RangeOption>('7d');

  // Fetch dashboard summary
  const {
    data: summary,
    isLoading: summaryLoading,
    error: summaryError,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: ['dashboard', 'summary', range],
    queryFn: () => getDashboardSummary(range),
  });

  // Fetch check-ins per day for chart
  const { data: chartData, isLoading: chartLoading } = useQuery({
    queryKey: ['dashboard', 'checkInsPerDay', range],
    queryFn: () => getCheckInsPerDay(range),
  });

  // Fetch top members
  const { data: topMembers, isLoading: topMembersLoading } = useQuery({
    queryKey: ['dashboard', 'topMembers'],
    queryFn: getTopMembers,
  });

  // Fetch members by plan
  const { data: membersByPlan } = useQuery({
    queryKey: ['dashboard', 'membersByPlan'],
    queryFn: getMembersByPlan,
  });

  if (summaryLoading) {
    return <LoadingState message="Loading dashboard..." />;
  }

  if (summaryError) {
    return (
      <ErrorState
        message="Failed to load dashboard data"
        onRetry={() => refetchSummary()}
      />
    );
  }

  // Format chart data for display
  const formattedChartData = chartData?.map((item) => ({
    ...item,
    dateLabel: format(new Date(item.date), 'MMM d'),
  }));

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Overview of your gym's performance"
        action={
          <div className="flex gap-2">
            <button
              onClick={() => setRange('7d')}
              className={`btn ${
                range === '7d' ? 'btn-primary' : 'btn-secondary'
              }`}
            >
              7 Days
            </button>
            <button
              onClick={() => setRange('30d')}
              className={`btn ${
                range === '30d' ? 'btn-primary' : 'btn-secondary'
              }`}
            >
              30 Days
            </button>
          </div>
        }
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <StatCard
          title="Active Members"
          value={summary?.activeMembersCount || 0}
          icon={Users}
          description="With valid memberships"
          color="blue"
        />
        <StatCard
          title="Check-ins Today"
          value={summary?.checkInsToday || 0}
          icon={UserCheck}
          description="Total visits today"
          color="green"
        />
        <StatCard
          title="New Members"
          value={summary?.newMembersLastXDays || 0}
          icon={UserPlus}
          description={`In the last ${summary?.rangeDays || 7} days`}
          color="purple"
        />
      </div>

      {/* Members by Plan Type */}
      <div className="card mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Members by Plan Type</h3>
            <p className="text-sm text-gray-500">Active memberships breakdown</p>
          </div>
          <Users className="w-5 h-5 text-cyan-600" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {membersByPlan?.filter(plan => ['daily', 'monthly', 'annual'].includes(plan.category)).map((plan) => (
            <div key={plan.category} className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-cyan-600">{plan.memberCount}</p>
              <p className="text-sm text-gray-600 capitalize">{plan.planName}</p>
            </div>
          ))}
          {(!membersByPlan || membersByPlan.length === 0) && (
            <p className="col-span-3 text-center text-gray-500 py-4">No active memberships</p>
          )}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Check-ins Chart */}
        <div className="lg:col-span-2 card">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Check-ins Over Time
              </h3>
              <p className="text-sm text-gray-500">
                Daily attendance for the past {range === '7d' ? '7' : '30'} days
              </p>
            </div>
            <div className="p-2 bg-cyan-50 rounded-lg">
              <TrendingUp className="w-5 h-5 text-cyan-600" />
            </div>
          </div>

          {chartLoading ? (
            <div className="h-64 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={formattedChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 12, fill: '#6b7280' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#6b7280' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1f2937',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                    labelStyle={{ color: '#9ca3af' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    name="Check-ins"
                    stroke="#0ea5e9"
                    strokeWidth={3}
                    dot={{ fill: '#0ea5e9', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Top Members */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Top Members
              </h3>
              <p className="text-sm text-gray-500">Most visits this month</p>
            </div>
            <div className="p-2 bg-yellow-50 rounded-lg">
              <Trophy className="w-5 h-5 text-yellow-600" />
            </div>
          </div>

          {topMembersLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="h-12 bg-gray-100 rounded-lg animate-pulse"
                />
              ))}
            </div>
          ) : topMembers && topMembers.length > 0 ? (
            <div className="space-y-3">
              {topMembers.slice(0, 5).map((member, index) => (
                <div
                  key={member.member_id}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                      index === 0
                        ? 'bg-yellow-100 text-yellow-700'
                        : index === 1
                        ? 'bg-gray-200 text-gray-700'
                        : index === 2
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">
                      {member.member_name}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-cyan-600">
                      {member.check_in_count}
                    </p>
                    <p className="text-xs text-gray-500">visits</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-8">
              No check-ins this month yet
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
