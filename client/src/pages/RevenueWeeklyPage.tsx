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
import { ArrowLeft, TrendingUp, Calendar, Users, DollarSign } from 'lucide-react';
import { getRevenueDetailed } from '../api/statistics';
import { LoadingState } from '../components/LoadingStates';

export default function RevenueWeeklyPage() {
  const { data: revenue, isLoading } = useQuery({
    queryKey: ['statistics', 'revenue-detailed'],
    queryFn: getRevenueDetailed,
    refetchInterval: 30000,
  });

  if (isLoading) {
    return <LoadingState message="Loading weekly data..." />;
  }

  const weeklyTotal = revenue?.weekly.reduce((sum, w) => sum + w.revenue, 0) || 0;
  const totalDailyPasses = revenue?.weekly.reduce((sum, w) => sum + w.dailyCount, 0) || 0;
  const totalMonthlyPasses = revenue?.weekly.reduce((sum, w) => sum + w.monthlyCount, 0) || 0;
  const totalAnnualPasses = revenue?.weekly.reduce((sum, w) => sum + w.annualCount, 0) || 0;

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
          <h1 className="text-2xl font-bold text-gray-900">Weekly Revenue Details</h1>
          <p className="text-gray-500">Last 4 weeks breakdown</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-sky-500 to-sky-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sky-100 text-sm font-medium">Total Revenue</p>
              <p className="text-3xl font-bold mt-1">₱{weeklyTotal.toLocaleString()}</p>
              <p className="text-sky-200 text-xs mt-2">Last 28 days</p>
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
          <div className="p-2 bg-sky-50 rounded-lg">
            <TrendingUp className="w-5 h-5 text-sky-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Revenue Trend</h2>
            <p className="text-sm text-gray-500">Weekly comparison</p>
          </div>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenue?.weekly || []} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis 
                dataKey="weekLabel" 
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
                labelFormatter={(label) => {
                  const week = revenue?.weekly.find(w => w.weekLabel === label);
                  if (week) {
                    return `${week.weekStart} to ${week.weekEnd}`;
                  }
                  return label;
                }}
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
                fill="#0ea5e9" 
                radius={[8, 8, 0, 0]} 
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detailed Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-sky-50 to-cyan-50">
          <h2 className="text-lg font-semibold text-gray-900">Weekly Breakdown</h2>
          <p className="text-sm text-gray-500">Detailed revenue and membership data</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Week</th>
                <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Date Range</th>
                <th className="text-center py-4 px-6 font-semibold text-gray-700 text-sm">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-cyan-500"></span>
                    Daily
                  </span>
                </th>
                <th className="text-center py-4 px-6 font-semibold text-gray-700 text-sm">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                    Monthly
                  </span>
                </th>
                <th className="text-center py-4 px-6 font-semibold text-gray-700 text-sm">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                    Annual
                  </span>
                </th>
                <th className="text-right py-4 px-6 font-semibold text-gray-700 text-sm">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {revenue?.weekly.map((week, index) => (
                <tr 
                  key={index} 
                  className="hover:bg-sky-50/50 transition-colors"
                >
                  <td className="py-4 px-6">
                    <span className="font-semibold text-gray-900">{week.weekLabel}</span>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-gray-500 text-sm">{week.weekStart}</span>
                    <span className="text-gray-400 mx-2">→</span>
                    <span className="text-gray-500 text-sm">{week.weekEnd}</span>
                  </td>
                  <td className="py-4 px-6 text-center">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-cyan-100 text-cyan-700 font-bold">
                      {week.dailyCount}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-center">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-sky-100 text-sky-700 font-bold">
                      {week.monthlyCount}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-center">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-bold">
                      {week.annualCount}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <span className="text-lg font-bold text-gray-900">₱{week.revenue.toLocaleString()}</span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gradient-to-r from-sky-100 to-cyan-100">
                <td colSpan={2} className="py-4 px-6 font-bold text-gray-900">TOTAL</td>
                <td className="py-4 px-6 text-center">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-cyan-500 text-white font-bold">
                    {totalDailyPasses}
                  </span>
                </td>
                <td className="py-4 px-6 text-center">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-sky-500 text-white font-bold">
                    {totalMonthlyPasses}
                  </span>
                </td>
                <td className="py-4 px-6 text-center">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-blue-500 text-white font-bold">
                    {totalAnnualPasses}
                  </span>
                </td>
                <td className="py-4 px-6 text-right">
                  <span className="text-xl font-bold text-gray-900">₱{weeklyTotal.toLocaleString()}</span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
