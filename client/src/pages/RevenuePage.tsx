import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { DollarSign, Calendar, Users, TrendingUp, ChevronRight } from 'lucide-react';
import { getRevenueDetailed } from '../api/statistics';
import { PageHeader } from '../components/Cards';
import { LoadingState } from '../components/LoadingStates';
import { format } from 'date-fns';

export default function RevenuePage() {
  const { data: revenue, isLoading } = useQuery({
    queryKey: ['statistics', 'revenue-detailed'],
    queryFn: getRevenueDetailed,
    refetchInterval: 30000,
  });

  if (isLoading) {
    return <LoadingState message="Loading revenue data..." />;
  }

  // Calculate totals for display
  const weeklyTotal = revenue?.weekly.reduce((sum, w) => sum + w.revenue, 0) || 0;
  const currentMonthData = revenue?.monthly[revenue.monthly.length - 1];
  const currentMonthRevenue = currentMonthData?.revenue || 0;

  // Prepare pie chart data for today's breakdown
  const todayBreakdown = revenue ? [
    { name: 'Daily Passes', value: revenue.today.dailyPasses, color: '#0ea5e9' },
    { name: 'Monthly Passes', value: revenue.today.monthlyPasses, color: '#06b6d4' },
    { name: 'Annual Passes', value: revenue.today.annualPasses, color: '#22d3d1' },
  ].filter(item => item.value > 0) : [];

  // Calculate totals by plan type
  const totalsByPlan = revenue?.monthly.reduce(
    (acc, month) => ({
      daily: acc.daily + month.dailyCount,
      monthly: acc.monthly + month.monthlyCount,
      annual: acc.annual + month.annualCount,
    }),
    { daily: 0, monthly: 0, annual: 0 }
  ) || { daily: 0, monthly: 0, annual: 0 };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Revenue"
        description="Track daily, weekly, and monthly revenue from memberships"
      />

      {/* Today's Revenue Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Today Card - Links to Daily Members */}
        <Link 
          to="/revenue/daily"
          className="card bg-gradient-to-br from-cyan-500 to-cyan-600 text-white hover:from-cyan-600 hover:to-cyan-700 transition-all transform hover:scale-[1.02] hover:shadow-lg cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-cyan-100 text-sm">Today's Revenue</p>
              <p className="text-2xl font-bold">
                ₱{(revenue?.today.revenue || 0).toLocaleString()}
              </p>
              <p className="text-cyan-200 text-xs mt-1">
                {format(new Date(), 'EEEE, MMM d, yyyy')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-8 h-8 text-cyan-200" />
              <ChevronRight className="w-5 h-5 text-cyan-200 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
          <p className="text-cyan-200 text-xs mt-3 flex items-center gap-1">
            <Users className="w-3 h-3" />
            Click to view daily members
          </p>
        </Link>

        {/* Weekly Card - Links to Weekly Details */}
        <Link 
          to="/revenue/weekly"
          className="card bg-gradient-to-br from-sky-500 to-sky-600 text-white hover:from-sky-600 hover:to-sky-700 transition-all transform hover:scale-[1.02] hover:shadow-lg cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sky-100 text-sm">Last 4 Weeks</p>
              <p className="text-2xl font-bold">₱{weeklyTotal.toLocaleString()}</p>
              <p className="text-sky-200 text-xs mt-1">Rolling 28-day total</p>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-8 h-8 text-sky-200" />
              <ChevronRight className="w-5 h-5 text-sky-200 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
          <p className="text-sky-200 text-xs mt-3 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            Click to view weekly breakdown
          </p>
        </Link>

        {/* Monthly Card - Links to Monthly Details */}
        <Link 
          to="/revenue/monthly"
          className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 transition-all transform hover:scale-[1.02] hover:shadow-lg cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm">This Month</p>
              <p className="text-2xl font-bold">₱{currentMonthRevenue.toLocaleString()}</p>
              <p className="text-blue-200 text-xs mt-1">{currentMonthData?.monthLabel}</p>
            </div>
            <div className="flex items-center gap-2">
              <DollarSign className="w-8 h-8 text-blue-200" />
              <ChevronRight className="w-5 h-5 text-blue-200 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
          <p className="text-blue-200 text-xs mt-3 flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            Click to view monthly breakdown
          </p>
        </Link>

        <div className="card bg-gradient-to-br from-indigo-500 to-indigo-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-indigo-100 text-sm">Total Sign-ups Today</p>
              <p className="text-2xl font-bold">
                {(revenue?.today.dailyPasses || 0) +
                  (revenue?.today.monthlyPasses || 0) +
                  (revenue?.today.annualPasses || 0)}
              </p>
              <p className="text-indigo-200 text-xs mt-1">New memberships</p>
            </div>
            <Users className="w-8 h-8 text-indigo-200" />
          </div>
        </div>
      </div>

      {/* Today's Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Sign-ups by Plan Type */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Today's Sign-ups</h3>
              <p className="text-sm text-gray-500">Memberships sold today by plan type</p>
            </div>
            <Calendar className="w-5 h-5 text-cyan-600" />
          </div>
          
          <div className="grid grid-cols-3 gap-4 mb-4">
            <Link 
              to="/revenue/daily"
              className="text-center p-4 bg-cyan-50 rounded-lg hover:bg-cyan-100 transition-colors cursor-pointer"
            >
              <p className="text-3xl font-bold text-cyan-600">
                {revenue?.today.dailyPasses || 0}
              </p>
              <p className="text-sm text-gray-500">Daily Passes</p>
              <p className="text-xs text-cyan-600 mt-1">View all →</p>
            </Link>
            <div className="text-center p-4 bg-sky-50 rounded-lg">
              <p className="text-3xl font-bold text-sky-600">
                {revenue?.today.monthlyPasses || 0}
              </p>
              <p className="text-sm text-gray-500">Monthly Passes</p>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <p className="text-3xl font-bold text-blue-600">
                {revenue?.today.annualPasses || 0}
              </p>
              <p className="text-sm text-gray-500">Annual Passes</p>
            </div>
          </div>

          {todayBreakdown.length > 0 && (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={todayBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {todayBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Total Members by Plan (Last 4 Months) */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Members by Plan Type</h3>
              <p className="text-sm text-gray-500">Total memberships sold (last 4 months)</p>
            </div>
            <Users className="w-5 h-5 text-cyan-600" />
          </div>

          <div className="grid grid-cols-3 gap-4 mb-4">
            <Link 
              to="/revenue/daily"
              className="text-center p-4 bg-cyan-50 rounded-lg border-2 border-cyan-200 hover:bg-cyan-100 hover:border-cyan-300 transition-all cursor-pointer"
            >
              <p className="text-3xl font-bold text-cyan-600">{totalsByPlan.daily}</p>
              <p className="text-sm text-gray-500">Daily Passes</p>
              <p className="text-xs text-gray-400 mt-1">Walk-ins</p>
              <p className="text-xs text-cyan-600 mt-1">View all →</p>
            </Link>
            <div className="text-center p-4 bg-sky-50 rounded-lg border-2 border-sky-200">
              <p className="text-3xl font-bold text-sky-600">{totalsByPlan.monthly}</p>
              <p className="text-sm text-gray-500">Monthly Passes</p>
              <p className="text-xs text-gray-400 mt-1">Regular members</p>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
              <p className="text-3xl font-bold text-blue-600">{totalsByPlan.annual}</p>
              <p className="text-sm text-gray-500">Annual Passes</p>
              <p className="text-xs text-gray-400 mt-1">Committed members</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
