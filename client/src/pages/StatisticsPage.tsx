import { useQuery } from '@tanstack/react-query';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, TrendingDown, Clock, Users, Activity } from 'lucide-react';
import {
  getMembersByPlan,
  getPlanDistribution,
  getCheckInPatterns,
  getMembershipTrends,
  getRetentionStats,
} from '../api/statistics';
import { PageHeader } from '../components/Cards';
import { LoadingState } from '../components/LoadingStates';

// Color palette for charts - light blue and cyan theme
const COLORS = ['#0ea5e9', '#06b6d4', '#22d3d1', '#67e8f9', '#a5f3fc', '#0284c7'];

// Helper to generate insights based on data parameters
function generateInsight(type: string, data: any): string {
  switch (type) {
    case 'planDistribution': {
      if (!data || data.length === 0) return 'No membership data available yet.';
      const topPlan = data.reduce((max: any, curr: any) => curr.count > max.count ? curr : max, data[0]);
      const percentage = topPlan.percentage;
      if (percentage > 60) {
        return `Strong preference for ${topPlan.name}! Consider promoting other plans to diversify membership.`;
      } else if (percentage > 40) {
        return `${topPlan.name} is the most popular choice. Good plan diversity with room for growth in other options.`;
      }
      return 'Well-balanced plan distribution across all membership types. Great diversification!';
    }
    case 'checkInPatterns': {
      const { peakDay, peakDayCount, slowestDay, peakHour } = data.insights;
      if (peakDayCount === 0) return 'No check-in data available yet. Start tracking member visits!';
      return `${peakDay} is your busiest day with ${peakDayCount} visits. Consider extra staffing. ${slowestDay} is quieter - great for maintenance or promotions. Peak hour is ${peakHour}.`;
    }
    case 'membershipTrends': {
      const { growthRate, trends } = data;
      if (trends.length === 0) return 'Start signing up members to see growth trends!';
      if (growthRate > 20) return `Excellent growth of ${growthRate}%! Your gym is expanding rapidly. Consider capacity planning.`;
      if (growthRate > 0) return `Steady growth of ${growthRate}%. Keep up the marketing efforts to accelerate.`;
      if (growthRate < -10) return `Membership declined by ${Math.abs(growthRate)}%. Consider member retention strategies and promotions.`;
      return `Stable membership numbers. Focus on retention and referral programs to boost growth.`;
    }
    case 'retention': {
      const { retentionRate, inactiveMembers, activeMembers } = data;
      if (activeMembers === 0 && inactiveMembers === 0) return 'No members registered yet.';
      if (retentionRate > 80) return `Excellent ${retentionRate}% retention! Your members love your gym. Focus on referral programs.`;
      if (retentionRate > 60) return `Good ${retentionRate}% retention rate. Engage inactive members with re-activation offers.`;
      if (retentionRate > 40) return `${retentionRate}% retention needs improvement. Consider member surveys and personalized follow-ups.`;
      return `Low ${retentionRate}% retention is concerning. Prioritize member experience and feedback collection.`;
    }
    default:
      return '';
  }
}

export default function StatisticsPage() {
  // Fetch all statistics data
  const { data: membersByPlan, isLoading: loadingPlans } = useQuery({
    queryKey: ['statistics', 'membersByPlan'],
    queryFn: getMembersByPlan,
  });

  const { data: distribution, isLoading: loadingDist } = useQuery({
    queryKey: ['statistics', 'planDistribution'],
    queryFn: getPlanDistribution,
  });

  const { data: patterns, isLoading: loadingPatterns } = useQuery({
    queryKey: ['statistics', 'checkInPatterns'],
    queryFn: getCheckInPatterns,
  });

  const { data: trends, isLoading: loadingTrends } = useQuery({
    queryKey: ['statistics', 'membershipTrends'],
    queryFn: getMembershipTrends,
  });

  const { data: retention, isLoading: loadingRetention } = useQuery({
    queryKey: ['statistics', 'retention'],
    queryFn: getRetentionStats,
  });

  const isLoading = loadingPlans || loadingDist || loadingPatterns || loadingTrends || loadingRetention;

  if (isLoading) {
    return <LoadingState message="Loading statistics..." />;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Statistics"
        description="In-depth analytics and insights for your gym"
      />

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Plan Distribution Pie Chart */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Membership Plan Distribution</h3>
              <p className="text-sm text-gray-500">Active members by plan type</p>
            </div>
            <Users className="w-5 h-5 text-cyan-600" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distribution?.data || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="count"
                  nameKey="name"
                  label={({ name, percentage }) => `${name}: ${percentage}%`}
                >
                  {(distribution?.data || []).map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {/* Insight Box */}
          <div className="mt-4 p-3 bg-sky-50 rounded-lg border border-sky-200">
            <p className="text-sm text-sky-800">
              <strong>💡 Insight:</strong> {generateInsight('planDistribution', distribution?.data || [])}
            </p>
          </div>
        </div>

        {/* Members by Plan Bar Chart */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Members by Plan</h3>
              <p className="text-sm text-gray-500">Member count breakdown by plan type</p>
            </div>
            <Users className="w-5 h-5 text-cyan-600" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={membersByPlan || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="planName" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="memberCount" name="Members" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Check-in Patterns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* By Day of Week */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Check-ins by Day of Week</h3>
              <p className="text-sm text-gray-500">Last 30 days pattern</p>
            </div>
            <Clock className="w-5 h-5 text-cyan-600" />
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={patterns?.byDayOfWeek || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Check-ins" fill="#22d3d1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {/* Insight Box */}
          {patterns && (
            <div className="mt-4 p-3 bg-sky-50 rounded-lg border border-sky-200">
              <p className="text-sm text-sky-800">
                <strong>💡 Insight:</strong> {generateInsight('checkInPatterns', patterns)}
              </p>
            </div>
          )}
        </div>

        {/* By Hour */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Check-ins by Hour</h3>
              <p className="text-sm text-gray-500">Peak activity times</p>
            </div>
            <Activity className="w-5 h-5 text-cyan-600" />
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={patterns?.byHour || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="hourLabel" tick={{ fontSize: 10 }} interval={2} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="count"
                  name="Check-ins"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  dot={{ fill: '#0ea5e9', r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Membership Trends */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Membership Trends</h3>
            <p className="text-sm text-gray-500">Last 6 months growth</p>
          </div>
          <div className="flex items-center gap-2">
            {trends && trends.growthRate >= 0 ? (
              <div className="flex items-center gap-1 text-green-600 bg-green-50 px-2 py-1 rounded-full text-sm">
                <TrendingUp className="w-4 h-4" />
                <span>+{trends.growthRate}%</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-red-600 bg-red-50 px-2 py-1 rounded-full text-sm">
                <TrendingDown className="w-4 h-4" />
                <span>{trends?.growthRate}%</span>
              </div>
            )}
          </div>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trends?.trends || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="monthLabel" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="newMemberships"
                name="New Members"
                stroke="#0ea5e9"
                strokeWidth={2}
                dot={{ fill: '#0ea5e9', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        {/* Insight Box */}
        {trends && (
          <div className="mt-4 p-3 bg-sky-50 rounded-lg border border-sky-200">
            <p className="text-sm text-sky-800">
              <strong>💡 Insight:</strong> {generateInsight('membershipTrends', trends)}
            </p>
          </div>
        )}
      </div>

      {/* Retention Stats */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Member Retention</h3>
            <p className="text-sm text-gray-500">Active vs inactive members</p>
          </div>
          <Users className="w-5 h-5 text-cyan-600" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-3xl font-bold text-gray-900">{retention?.totalMembers || 0}</p>
            <p className="text-sm text-gray-500">Total Members</p>
          </div>
          <div className="text-center p-4 bg-cyan-50 rounded-lg">
            <p className="text-3xl font-bold text-cyan-600">{retention?.activeMembers || 0}</p>
            <p className="text-sm text-gray-500">Active</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-3xl font-bold text-gray-400">{retention?.inactiveMembers || 0}</p>
            <p className="text-sm text-gray-500">Inactive</p>
          </div>
          <div className="text-center p-4 bg-sky-50 rounded-lg">
            <p className="text-3xl font-bold text-sky-600">{retention?.retentionRate || 0}%</p>
            <p className="text-sm text-gray-500">Retention Rate</p>
          </div>
        </div>
        {/* Retention Progress Bar */}
        <div className="mb-4">
          <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-sky-500 transition-all duration-500"
              style={{ width: `${retention?.retentionRate || 0}%` }}
            />
          </div>
        </div>
        {/* Insight Box */}
        {retention && (
          <div className="p-3 bg-sky-50 rounded-lg border border-sky-200">
            <p className="text-sm text-sky-800">
              <strong>💡 Insight:</strong> {generateInsight('retention', retention)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
