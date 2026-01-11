import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { ArrowLeft, Calendar, Users, DollarSign, TrendingUp } from 'lucide-react';
import { getRevenueDetailed } from '../api/statistics';
import { LoadingState } from '../components/LoadingStates';

export default function RevenueMonthlyPage() {
  const { data: revenue, isLoading } = useQuery({
    queryKey: ['statistics', 'revenue-detailed'],
    queryFn: getRevenueDetailed,
    refetchInterval: 30000,
  });

  if (isLoading) {
    return <LoadingState message="Loading monthly data..." />;
  }

  const monthlyTotal = revenue?.monthly.reduce((sum, m) => sum + m.revenue, 0) || 0;
  const totalDailyPasses = revenue?.monthly.reduce((sum, m) => sum + m.dailyCount, 0) || 0;
  const totalMonthlyPasses = revenue?.monthly.reduce((sum, m) => sum + m.monthlyCount, 0) || 0;
  const totalAnnualPasses = revenue?.monthly.reduce((sum, m) => sum + m.annualCount, 0) || 0;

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
          <h1 className="text-2xl font-bold text-gray-900">Monthly Revenue Details</h1>
          <p className="text-gray-500">Last 4 months breakdown</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Total Revenue</p>
              <p className="text-3xl font-bold mt-1">₱{monthlyTotal.toLocaleString()}</p>
              <p className="text-blue-200 text-xs mt-2">Last 4 months</p>
            </div>
            <div className="p-3 bg-white/20 rounded-xl">
              <DollarSign className="w-8 h-8" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium">Daily Passes</p>
              <p className="text-3xl font-bold text-cyan-600 mt-1">{totalDailyPasses}</p>
              <p className="text-gray-400 text-xs mt-2">Walk-in members</p>
            </div>
            <div className="p-3 bg-cyan-50 rounded-xl">
              <Users className="w-6 h-6 text-cyan-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium">Monthly Passes</p>
              <p className="text-3xl font-bold text-sky-600 mt-1">{totalMonthlyPasses}</p>
              <p className="text-gray-400 text-xs mt-2">Regular members</p>
            </div>
            <div className="p-3 bg-sky-50 rounded-xl">
              <Calendar className="w-6 h-6 text-sky-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium">Annual Passes</p>
              <p className="text-3xl font-bold text-blue-600 mt-1">{totalAnnualPasses}</p>
              <p className="text-gray-400 text-xs mt-2">Committed members</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-xl">
              <TrendingUp className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-blue-50 rounded-lg">
            <Calendar className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Monthly Revenue Trend</h2>
            <p className="text-sm text-gray-500">Month-over-month comparison</p>
          </div>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenue?.monthly || []} barSize={50}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis 
                dataKey="monthLabel" 
                tick={{ fontSize: 12, fill: '#6b7280' }}
                axisLine={{ stroke: '#e5e7eb' }}
              />
              <YAxis 
                tick={{ fontSize: 12, fill: '#6b7280' }}
                axisLine={{ stroke: '#e5e7eb' }}
                tickFormatter={(value) => `₱${value.toLocaleString()}`}
              />
              <Tooltip 
                formatter={(value: number) => [`₱${value.toLocaleString()}`, 'Revenue']}
                contentStyle={{ 
                  borderRadius: '12px', 
                  border: 'none', 
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' 
                }}
              />
              <Legend />
              <Bar 
                dataKey="revenue" 
                name="Revenue (₱)" 
                fill="#3b82f6" 
                radius={[8, 8, 0, 0]} 
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detailed Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
          <h2 className="text-lg font-semibold text-gray-900">Monthly Breakdown</h2>
          <p className="text-sm text-gray-500">Detailed revenue and membership data by month</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Month</th>
                <th className="text-center py-4 px-6 font-semibold text-gray-700 text-sm">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-cyan-500"></span>
                    Daily Passes
                  </span>
                </th>
                <th className="text-center py-4 px-6 font-semibold text-gray-700 text-sm">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                    Monthly Passes
                  </span>
                </th>
                <th className="text-center py-4 px-6 font-semibold text-gray-700 text-sm">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                    Annual Passes
                  </span>
                </th>
                <th className="text-center py-4 px-6 font-semibold text-gray-700 text-sm">Total Members</th>
                <th className="text-right py-4 px-6 font-semibold text-gray-700 text-sm">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {revenue?.monthly.map((month, index) => {
                const totalMembers = month.dailyCount + month.monthlyCount + month.annualCount;
                return (
                  <tr 
                    key={index} 
                    className="hover:bg-blue-50/50 transition-colors"
                  >
                    <td className="py-4 px-6">
                      <span className="font-semibold text-gray-900">{month.monthLabel}</span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <span className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-cyan-100 text-cyan-700 font-bold text-lg">
                        {month.dailyCount}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <span className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-sky-100 text-sky-700 font-bold text-lg">
                        {month.monthlyCount}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <span className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-100 text-blue-700 font-bold text-lg">
                        {month.annualCount}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <span className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gray-100 text-gray-700 font-bold text-lg">
                        {totalMembers}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <span className="text-xl font-bold text-gray-900">₱{month.revenue.toLocaleString()}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-gradient-to-r from-blue-100 to-indigo-100">
                <td className="py-4 px-6 font-bold text-gray-900">TOTAL</td>
                <td className="py-4 px-6 text-center">
                  <span className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-cyan-500 text-white font-bold text-lg">
                    {totalDailyPasses}
                  </span>
                </td>
                <td className="py-4 px-6 text-center">
                  <span className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-sky-500 text-white font-bold text-lg">
                    {totalMonthlyPasses}
                  </span>
                </td>
                <td className="py-4 px-6 text-center">
                  <span className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-500 text-white font-bold text-lg">
                    {totalAnnualPasses}
                  </span>
                </td>
                <td className="py-4 px-6 text-center">
                  <span className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gray-500 text-white font-bold text-lg">
                    {totalDailyPasses + totalMonthlyPasses + totalAnnualPasses}
                  </span>
                </td>
                <td className="py-4 px-6 text-right">
                  <span className="text-2xl font-bold text-gray-900">₱{monthlyTotal.toLocaleString()}</span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
