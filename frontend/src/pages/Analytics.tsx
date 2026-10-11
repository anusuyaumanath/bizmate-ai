import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  Calendar,
  CheckCircle,
  UserPlus,
  Users,
  XCircle,
  Download,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Sparkles,
  Scissors,
  UserCheck,
  ChevronRight,
  Info
} from 'lucide-react';
import { analyticsApi, type DashboardAnalyticsResponse } from '../api/analytics';

const Analytics = () => {
  const navigate = useNavigate();
  const [range, setRange] = useState<string>('30d');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [serviceSort, setServiceSort] = useState<'bookings' | 'revenue'>('bookings');
  const [staffSort, setStaffSort] = useState<'appointments' | 'revenue' | 'completionRate'>('revenue');
  const [data, setData] = useState<DashboardAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await analyticsApi.getDashboardAnalytics(range, fromDate, toDate);
      setData(res);
    } catch (err: any) {
      console.error('Failed to load analytics', err);
      setError(err.message || 'Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [range]);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (fromDate && toDate) {
      fetchAnalytics();
    }
  };

  const handleExportCsv = async () => {
    try {
      await analyticsApi.exportCsvReport(range, fromDate, toDate);
    } catch (err) {
      alert('Failed to download CSV export report.');
    }
  };

  if (loading && !data) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-gray-500">Loading business analytics...</p>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="p-8 text-center space-y-4">
        <div className="p-6 max-w-md mx-auto bg-red-50 border border-red-200 rounded-2xl text-red-700">
          <p className="font-semibold">Unable to load analytics</p>
          <p className="text-xs mt-1 text-red-600">{error}</p>
          <button
            onClick={fetchAnalytics}
            className="mt-4 px-4 py-2 bg-red-600 text-white text-xs font-semibold rounded-xl hover:bg-red-700 transition-all"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const overview = data?.overview;
  const metrics = overview?.metrics;
  const hasPrevData = overview?.hasPrevData;

  // Sorted Services
  const servicesList = [...(data?.services || [])].sort((a, b) => {
    if (serviceSort === 'revenue') return b.revenue - a.revenue;
    return b.bookings - a.bookings;
  });

  // Sorted Staff
  const staffList = [...(data?.staff || [])].sort((a, b) => {
    if (staffSort === 'appointments') return b.appointments - a.appointments;
    if (staffSort === 'completionRate') return b.completionRate - a.completionRate;
    return b.revenue - a.revenue;
  });

  // Max Revenue calculation for chart scaling
  const maxRevenue = data?.revenueSeries && data.revenueSeries.length > 0
    ? Math.max(...data.revenueSeries.map(r => r.revenue), 100)
    : 100;

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">
            Understand your business performance and make smarter decisions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Range Selector */}
          <div className="inline-flex p-1 bg-white border border-gray-200 rounded-xl shadow-sm text-xs font-semibold">
            {[
              { label: '7 Days', val: '7d' },
              { label: '30 Days', val: '30d' },
              { label: '90 Days', val: '90d' },
              { label: 'This Year', val: 'year' },
              { label: 'Custom', val: 'custom' },
            ].map(item => (
              <button
                key={item.val}
                onClick={() => setRange(item.val)}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  range === item.val
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Export CSV Button */}
          <button
            onClick={handleExportCsv}
            className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-xl shadow-xs transition-all"
          >
            <Download size={15} />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Custom Date Pickers */}
      {range === 'custom' && (
        <form onSubmit={handleCustomSubmit} className="bg-white p-4 border border-gray-200 rounded-2xl flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-gray-600">From:</span>
            <input
              type="date"
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
              className="px-3 py-1.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              required
            />
          </div>
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-gray-600">To:</span>
            <input
              type="date"
              value={toDate}
              onChange={e => setToDate(e.target.value)}
              className="px-3 py-1.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              required
            />
          </div>
          <button
            type="submit"
            className="px-4 py-1.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-all"
          >
            Apply Custom Range
          </button>
        </form>
      )}

      {/* Section 1: 6 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Total Revenue */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Revenue</p>
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <TrendingUp size={18} />
              </div>
            </div>
            <p className="text-3xl font-bold text-gray-900 mt-3">
              ₹{(metrics?.revenue.current || 0).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-50 text-xs">
            {hasPrevData && metrics?.revenue.changePct !== null && metrics?.revenue.changePct !== undefined ? (
              <div className="flex items-center space-x-1 font-semibold">
                {metrics.revenue.changePct >= 0 ? (
                  <span className="text-emerald-600 flex items-center">
                    <ArrowUpRight size={14} /> +{metrics.revenue.changePct}%
                  </span>
                ) : (
                  <span className="text-red-600 flex items-center">
                    <ArrowDownRight size={14} /> {metrics.revenue.changePct}%
                  </span>
                )}
                <span className="text-gray-400 font-normal">vs previous period</span>
              </div>
            ) : (
              <span className="text-gray-400 font-medium">Not enough historical data</span>
            )}
          </div>
        </div>

        {/* Total Appointments */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Appointments</p>
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <Calendar size={18} />
              </div>
            </div>
            <p className="text-3xl font-bold text-gray-900 mt-3">
              {metrics?.totalAppointments.current || 0}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-50 text-xs">
            {hasPrevData && metrics?.totalAppointments.changePct !== null && metrics?.totalAppointments.changePct !== undefined ? (
              <div className="flex items-center space-x-1 font-semibold">
                {metrics.totalAppointments.changePct >= 0 ? (
                  <span className="text-emerald-600 flex items-center">
                    <ArrowUpRight size={14} /> +{metrics.totalAppointments.changePct}%
                  </span>
                ) : (
                  <span className="text-red-600 flex items-center">
                    <ArrowDownRight size={14} /> {metrics.totalAppointments.changePct}%
                  </span>
                )}
                <span className="text-gray-400 font-normal">vs previous period</span>
              </div>
            ) : (
              <span className="text-gray-400 font-medium">Not enough historical data</span>
            )}
          </div>
        </div>

        {/* Completed Appointments */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Completed Appointments</p>
              <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
                <CheckCircle size={18} />
              </div>
            </div>
            <p className="text-3xl font-bold text-gray-900 mt-3">
              {metrics?.completedAppointments.current || 0}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-50 text-xs">
            {hasPrevData && metrics?.completedAppointments.changePct !== null && metrics?.completedAppointments.changePct !== undefined ? (
              <div className="flex items-center space-x-1 font-semibold">
                {metrics.completedAppointments.changePct >= 0 ? (
                  <span className="text-emerald-600 flex items-center">
                    <ArrowUpRight size={14} /> +{metrics.completedAppointments.changePct}%
                  </span>
                ) : (
                  <span className="text-red-600 flex items-center">
                    <ArrowDownRight size={14} /> {metrics.completedAppointments.changePct}%
                  </span>
                )}
                <span className="text-gray-400 font-normal">vs previous period</span>
              </div>
            ) : (
              <span className="text-gray-400 font-medium">Not enough historical data</span>
            )}
          </div>
        </div>

        {/* New Customers */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">New Customers</p>
              <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                <UserPlus size={18} />
              </div>
            </div>
            <p className="text-3xl font-bold text-gray-900 mt-3">
              {metrics?.newCustomers.current || 0}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-50 text-xs">
            {hasPrevData && metrics?.newCustomers.changePct !== null && metrics?.newCustomers.changePct !== undefined ? (
              <div className="flex items-center space-x-1 font-semibold">
                {metrics.newCustomers.changePct >= 0 ? (
                  <span className="text-emerald-600 flex items-center">
                    <ArrowUpRight size={14} /> +{metrics.newCustomers.changePct}%
                  </span>
                ) : (
                  <span className="text-red-600 flex items-center">
                    <ArrowDownRight size={14} /> {metrics.newCustomers.changePct}%
                  </span>
                )}
                <span className="text-gray-400 font-normal">vs previous period</span>
              </div>
            ) : (
              <span className="text-gray-400 font-medium">Not enough historical data</span>
            )}
          </div>
        </div>

        {/* Repeat Customers */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Repeat Customers</p>
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                <Users size={18} />
              </div>
            </div>
            <p className="text-3xl font-bold text-gray-900 mt-3">
              {metrics?.repeatCustomers.current || 0}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-50 text-xs text-gray-400 font-medium">
            Clients with &gt;1 salon visit
          </div>
        </div>

        {/* Cancellation Rate */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Cancellation Rate</p>
              <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
                <XCircle size={18} />
              </div>
            </div>
            <p className="text-3xl font-bold text-gray-900 mt-3">
              {metrics?.cancellationRate.current || 0}%
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-50 text-xs">
            {hasPrevData && metrics?.cancellationRate.changePct !== null && metrics?.cancellationRate.changePct !== undefined ? (
              <div className="flex items-center space-x-1 font-semibold">
                {metrics.cancellationRate.changePct <= 0 ? (
                  <span className="text-emerald-600 flex items-center">
                    <ArrowDownRight size={14} /> {metrics.cancellationRate.changePct}%
                  </span>
                ) : (
                  <span className="text-rose-600 flex items-center">
                    <ArrowUpRight size={14} /> +{metrics.cancellationRate.changePct}%
                  </span>
                )}
                <span className="text-gray-400 font-normal">vs previous period</span>
              </div>
            ) : (
              <span className="text-gray-400 font-medium">Not enough historical data</span>
            )}
          </div>
        </div>
      </div>

      {/* AI Factual Insights Section */}
      {data?.insights && data.insights.length > 0 && (
        <div className="bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-900 rounded-3xl p-6 text-white shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
              <Sparkles size={16} />
              <span>BizMate AI Business Insights</span>
            </div>
            <button
              onClick={() => navigate('/dashboard/ai')}
              className="flex items-center space-x-1 text-xs text-indigo-200 hover:text-white transition-colors font-medium"
            >
              <span>Ask BizMate AI</span>
              <ChevronRight size={14} />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
            {data.insights.map((ins, i) => (
              <div key={i} className="bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-xs text-gray-100 flex items-start space-x-3">
                <Info size={16} className="text-amber-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{ins}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Revenue & Appointment Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Revenue Over Time Chart */}
        <div className="lg:col-span-2 bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-gray-900">Revenue Over Time</h2>
                <p className="text-xs text-gray-500 mt-0.5">Real completed appointment revenue.</p>
              </div>
              <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full">
                ₹{(metrics?.revenue.current || 0).toLocaleString('en-IN')} Total
              </span>
            </div>

            {!data?.revenueSeries || data.revenueSeries.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-center text-gray-400 text-xs">
                <div>
                  <TrendingUp size={32} className="mx-auto text-gray-300 mb-2" />
                  <p className="font-semibold text-gray-600">No completed revenue in this period</p>
                  <p className="mt-1 text-gray-400">Complete appointments to populate revenue analytics.</p>
                </div>
              </div>
            ) : (
              <div className="h-64 mt-6 flex items-end space-x-2 border-b border-gray-100 pb-2 overflow-x-auto">
                {data.revenueSeries.map((pt, idx) => {
                  const pct = Math.max(8, Math.round((pt.revenue / maxRevenue) * 100));
                  return (
                    <div key={idx} className="flex-1 flex flex-col items-center group min-w-[28px]">
                      <div className="text-[10px] text-gray-600 font-semibold opacity-0 group-hover:opacity-100 transition-opacity mb-1 bg-gray-900 text-white px-1.5 py-0.5 rounded shadow">
                        ₹{pt.revenue.toLocaleString('en-IN')}
                      </div>
                      <div
                        style={{ height: `${pct}%` }}
                        className="w-full bg-gradient-to-t from-primary/80 to-indigo-500 rounded-t-lg group-hover:from-primary group-hover:to-indigo-600 transition-all cursor-pointer shadow-xs"
                      ></div>
                      <span className="text-[10px] text-gray-400 mt-2 rotate-45 md:rotate-0 origin-left">
                        {pt.date.split('-').slice(1).join('/')}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Appointment Status Breakdown */}
        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">Appointment Analytics</h2>
            <p className="text-xs text-gray-500 mt-0.5">Status breakdown of salon bookings.</p>

            <div className="mt-6 space-y-4">
              <div className="p-4 bg-gray-50 rounded-xl space-y-3">
                <div className="flex justify-between items-center text-xs font-semibold text-gray-700">
                  <span>Total Bookings</span>
                  <span className="text-sm font-bold text-gray-900">{data?.appointmentSeries.totalBookings || 0}</span>
                </div>

                {/* Progress bar */}
                {data?.appointmentSeries.totalBookings && data.appointmentSeries.totalBookings > 0 ? (
                  <div className="h-3 w-full bg-gray-200 rounded-full overflow-hidden flex">
                    <div
                      style={{ width: `${(data.appointmentSeries.completed / data.appointmentSeries.totalBookings) * 100}%` }}
                      className="bg-emerald-500 h-full"
                      title="Completed"
                    ></div>
                    <div
                      style={{ width: `${(data.appointmentSeries.confirmed / data.appointmentSeries.totalBookings) * 100}%` }}
                      className="bg-blue-500 h-full"
                      title="Confirmed"
                    ></div>
                    <div
                      style={{ width: `${(data.appointmentSeries.pending / data.appointmentSeries.totalBookings) * 100}%` }}
                      className="bg-amber-500 h-full"
                      title="Pending"
                    ></div>
                    <div
                      style={{ width: `${(data.appointmentSeries.cancelled / data.appointmentSeries.totalBookings) * 100}%` }}
                      className="bg-rose-500 h-full"
                      title="Cancelled"
                    ></div>
                  </div>
                ) : (
                  <div className="h-3 w-full bg-gray-100 rounded-full"></div>
                )}
              </div>

              <div className="space-y-2 text-xs font-medium text-gray-600">
                <div className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    <span>Completed Bookings</span>
                  </div>
                  <span className="font-bold text-gray-900">{data?.appointmentSeries.completed || 0}</span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                    <span>Confirmed Bookings</span>
                  </div>
                  <span className="font-bold text-gray-900">{data?.appointmentSeries.confirmed || 0}</span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                    <span>Pending Bookings</span>
                  </div>
                  <span className="font-bold text-gray-900">{data?.appointmentSeries.pending || 0}</span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                    <span>Cancelled Bookings</span>
                  </div>
                  <span className="font-bold text-gray-900">{data?.appointmentSeries.cancelled || 0}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Top Services & Staff Performance Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Top Services Table */}
        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-gray-900 flex items-center space-x-2">
                <Scissors size={18} className="text-primary" />
                <span>Top Services</span>
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">Popularity & revenue contribution per service.</p>
            </div>

            {/* Toggle */}
            <div className="inline-flex p-1 bg-gray-100 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setServiceSort('bookings')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  serviceSort === 'bookings' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Most Booked
              </button>
              <button
                onClick={() => setServiceSort('revenue')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  serviceSort === 'revenue' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Highest Revenue
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {servicesList.length === 0 ? (
              <p className="py-8 text-center text-xs text-gray-400">No service bookings recorded for this range.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 uppercase font-semibold">
                  <tr>
                    <th className="px-4 py-3 rounded-l-xl">Service</th>
                    <th className="px-4 py-3">Bookings</th>
                    <th className="px-4 py-3">Revenue</th>
                    <th className="px-4 py-3 rounded-r-xl">% of Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {servicesList.map(srv => (
                    <tr key={srv.serviceId} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-4 py-3.5 font-semibold text-gray-900">{srv.name}</td>
                      <td className="px-4 py-3.5 text-gray-600 font-medium">{srv.bookings}</td>
                      <td className="px-4 py-3.5 text-gray-900 font-semibold">₹{srv.revenue.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center space-x-2">
                          <div className="w-16 h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              style={{ width: `${Math.min(100, srv.percentageOfTotal)}%` }}
                              className="bg-primary h-full"
                            ></div>
                          </div>
                          <span className="font-semibold text-gray-700">{srv.percentageOfTotal}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Staff Performance Table */}
        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-gray-900 flex items-center space-x-2">
                <UserCheck size={18} className="text-indigo-600" />
                <span>Staff Performance</span>
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">Factual activity breakdown per team member.</p>
            </div>

            {/* Sort Dropdown / Buttons */}
            <div className="flex items-center space-x-1 text-xs font-semibold bg-gray-100 p-1 rounded-xl">
              <button
                onClick={() => setStaffSort('revenue')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  staffSort === 'revenue' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
                }`}
              >
                Revenue
              </button>
              <button
                onClick={() => setStaffSort('appointments')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  staffSort === 'appointments' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
                }`}
              >
                Bookings
              </button>
              <button
                onClick={() => setStaffSort('completionRate')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  staffSort === 'completionRate' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
                }`}
              >
                Rate
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {staffList.length === 0 ? (
              <p className="py-8 text-center text-xs text-gray-400">No staff members found.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 uppercase font-semibold">
                  <tr>
                    <th className="px-4 py-3 rounded-l-xl">Name</th>
                    <th className="px-4 py-3">Bookings</th>
                    <th className="px-4 py-3">Completed</th>
                    <th className="px-4 py-3">Revenue</th>
                    <th className="px-4 py-3 rounded-r-xl">Completion Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {staffList.map(st => (
                    <tr key={st.staffId} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-gray-900">{st.name}</p>
                        <p className="text-[10px] text-gray-400">{st.role}</p>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-gray-600">{st.appointments}</td>
                      <td className="px-4 py-3.5 font-medium text-emerald-600">{st.completed}</td>
                      <td className="px-4 py-3.5 font-semibold text-gray-900">₹{st.revenue.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3.5">
                        <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 font-bold rounded-full">
                          {st.completionRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Customer Analytics & Retention Engine Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Customer Metrics */}
        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm space-y-6">
          <div>
            <h2 className="text-base font-bold text-gray-900">Customer Metrics</h2>
            <p className="text-xs text-gray-500 mt-0.5">Calculated from your client database.</p>
          </div>

          <div className="space-y-4 text-xs">
            <div className="flex justify-between items-center p-3.5 bg-gray-50 rounded-xl">
              <span className="font-medium text-gray-600">Total Registered Clients</span>
              <span className="text-base font-bold text-gray-900">{data?.customer.totalCustomers || 0}</span>
            </div>

            <div className="flex justify-between items-center p-3.5 bg-gray-50 rounded-xl">
              <span className="font-medium text-gray-600">New Clients (In Period)</span>
              <span className="text-base font-bold text-amber-600">{data?.customer.newCustomers || 0}</span>
            </div>

            <div className="flex justify-between items-center p-3.5 bg-gray-50 rounded-xl">
              <span className="font-medium text-gray-600">Average Visits Per Client</span>
              <span className="text-base font-bold text-indigo-600">{data?.customer.avgVisitsPerCustomer || 0}</span>
            </div>

            <div className="flex justify-between items-center p-3.5 bg-gray-50 rounded-xl">
              <span className="font-medium text-gray-600">Average Spend Per Client</span>
              <span className="text-base font-bold text-emerald-600">₹{(data?.customer.avgSpendPerCustomer || 0).toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Customer Retention Module */}
        <div className="lg:col-span-2 bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-gray-900">Customer Retention</h2>
                <p className="text-xs text-gray-500 mt-0.5">Active vs. lapsed client engagement breakdown.</p>
              </div>
              <button
                onClick={() => navigate('/dashboard/ai')}
                className="flex items-center space-x-1.5 px-4 py-2 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-xs"
              >
                <span>View Retention Opportunities</span>
                <ChevronRight size={14} />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
              <div className="p-4 bg-emerald-50/60 border border-emerald-100 rounded-2xl text-center">
                <p className="text-xs font-semibold text-emerald-800">Active Clients</p>
                <p className="text-2xl font-bold text-emerald-900 mt-1">{data?.retention.activeCustomers || 0}</p>
                <p className="text-[10px] text-emerald-600 mt-1">Visited in &lt;30 days</p>
              </div>

              <div className="p-4 bg-amber-50/60 border border-amber-100 rounded-2xl text-center">
                <p className="text-xs font-semibold text-amber-800">30+ Days Inactive</p>
                <p className="text-2xl font-bold text-amber-900 mt-1">{data?.retention.inactive30Days || 0}</p>
                <p className="text-[10px] text-amber-600 mt-1">At-risk clients</p>
              </div>

              <div className="p-4 bg-orange-50/60 border border-orange-100 rounded-2xl text-center">
                <p className="text-xs font-semibold text-orange-800">60+ Days Inactive</p>
                <p className="text-2xl font-bold text-orange-900 mt-1">{data?.retention.inactive60Days || 0}</p>
                <p className="text-[10px] text-orange-600 mt-1">Lapsed clients</p>
              </div>

              <div className="p-4 bg-rose-50/60 border border-rose-100 rounded-2xl text-center">
                <p className="text-xs font-semibold text-rose-800">90+ Days Inactive</p>
                <p className="text-2xl font-bold text-rose-900 mt-1">{data?.retention.inactive90Days || 0}</p>
                <p className="text-[10px] text-rose-600 mt-1">Lost opportunity</p>
              </div>
            </div>
          </div>

          <div className="p-4 bg-gray-50 rounded-2xl text-xs text-gray-600 flex items-center justify-between">
            <span className="font-medium">
              BizMate AI can automatically generate custom SMS & WhatsApp marketing campaigns for inactive clients.
            </span>
            <button
              onClick={() => navigate('/dashboard/ai')}
              className="text-primary font-bold hover:underline shrink-0 ml-4"
            >
              Launch AI Campaign →
            </button>
          </div>
        </div>
      </div>

      {/* Busiest Times Section */}
      <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm space-y-6">
        <div>
          <h2 className="text-base font-bold text-gray-900 flex items-center space-x-2">
            <Clock size={18} className="text-amber-500" />
            <span>Busiest Times & Peak Schedule</span>
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">Analyze appointment booking density across days and hours.</p>
        </div>

        {!data?.busiestTimes.hasEnoughData ? (
          <div className="p-8 bg-gray-50 rounded-2xl text-center text-gray-500 text-xs font-medium space-y-1">
            <Clock size={28} className="mx-auto text-gray-400 mb-2" />
            <p className="font-bold text-gray-800">Not enough appointment data yet.</p>
            <p className="text-gray-400">Add more appointments to visualize your weekly busiest days and hours.</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-2xl">
                <p className="text-xs font-semibold text-indigo-700 uppercase">Busiest Day</p>
                <p className="text-xl font-bold text-indigo-900 mt-1">{data.busiestTimes.busiestDay || 'N/A'}</p>
              </div>

              <div className="p-4 bg-purple-50 border border-purple-100 rounded-2xl">
                <p className="text-xs font-semibold text-purple-700 uppercase">Busiest Time Period</p>
                <p className="text-xl font-bold text-purple-900 mt-1">{data.busiestTimes.busiestTimePeriod || 'N/A'}</p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                <p className="text-xs font-semibold text-slate-600 uppercase">Least Busy Day</p>
                <p className="text-xl font-bold text-slate-800 mt-1">{data.busiestTimes.leastBusyDay || 'N/A'}</p>
              </div>
            </div>

            {/* Heatmap Grid Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-center text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 font-semibold uppercase">
                    <th className="px-4 py-3 text-left">Day</th>
                    <th className="px-4 py-3">Morning (8 AM - 12 PM)</th>
                    <th className="px-4 py-3">Afternoon (12 PM - 4 PM)</th>
                    <th className="px-4 py-3">Evening (4 PM - 8 PM)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.busiestTimes.heatmap.map(hm => (
                    <tr key={hm.day} className="hover:bg-gray-50/50">
                      <td className="px-4 py-3 text-left font-semibold text-gray-900">{hm.day}</td>
                      <td className="px-4 py-3">
                        <span className={`px-3 py-1.5 rounded-lg font-bold inline-block ${
                          hm.morning > 3 ? 'bg-primary text-white' :
                          hm.morning > 0 ? 'bg-primary/20 text-primary' : 'bg-gray-100 text-gray-400'
                        }`}>
                          {hm.morning}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-3 py-1.5 rounded-lg font-bold inline-block ${
                          hm.afternoon > 3 ? 'bg-primary text-white' :
                          hm.afternoon > 0 ? 'bg-primary/20 text-primary' : 'bg-gray-100 text-gray-400'
                        }`}>
                          {hm.afternoon}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-3 py-1.5 rounded-lg font-bold inline-block ${
                          hm.evening > 3 ? 'bg-primary text-white' :
                          hm.evening > 0 ? 'bg-primary/20 text-primary' : 'bg-gray-100 text-gray-400'
                        }`}>
                          {hm.evening}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Analytics;
