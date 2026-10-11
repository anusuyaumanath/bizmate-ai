import { API_URL, getAuthToken } from './apiClient';

export interface OverviewMetricItem {
  current: number;
  previous?: number;
  changePct?: number | null;
}

export interface OverviewAnalytics {
  startDate: string;
  endDate: string;
  hasPrevData: boolean;
  metrics: {
    revenue: OverviewMetricItem;
    totalAppointments: OverviewMetricItem;
    completedAppointments: OverviewMetricItem;
    newCustomers: OverviewMetricItem;
    repeatCustomers: OverviewMetricItem;
    cancellationRate: OverviewMetricItem;
  };
}

export interface RevenuePoint {
  date: string;
  revenue: number;
  completedAppointments: number;
}

export interface AppointmentSummary {
  totalBookings: number;
  completed: number;
  confirmed: number;
  pending: number;
  cancelled: number;
  noshow: number;
}

export interface ServicePerformanceItem {
  serviceId: string;
  name: string;
  category: string;
  bookings: number;
  completedCount: number;
  revenue: number;
  percentageOfTotal: number;
}

export interface StaffPerformanceItem {
  staffId: string;
  name: string;
  role: string;
  appointments: number;
  completed: number;
  cancelled: number;
  revenue: number;
  completionRate: number;
}

export interface CustomerAnalyticsData {
  totalCustomers: number;
  newCustomers: number;
  returningCustomers: number;
  avgVisitsPerCustomer: number;
  avgSpendPerCustomer: number;
}

export interface RetentionAnalyticsData {
  totalCustomers: number;
  activeCustomers: number;
  atRiskCustomers: number;
  inactive30Days: number;
  inactive60Days: number;
  inactive90Days: number;
}

export interface HeatmapItem {
  day: string;
  morning: number;
  afternoon: number;
  evening: number;
}

export interface BusiestTimesData {
  hasEnoughData: boolean;
  message?: string;
  busiestDay: string | null;
  busiestTimePeriod: string | null;
  leastBusyDay: string | null;
  heatmap: HeatmapItem[];
}

export interface DashboardAnalyticsResponse {
  overview: OverviewAnalytics;
  revenueSeries: RevenuePoint[];
  appointmentSeries: AppointmentSummary;
  services: ServicePerformanceItem[];
  staff: StaffPerformanceItem[];
  customer: CustomerAnalyticsData;
  retention: RetentionAnalyticsData;
  busiestTimes: BusiestTimesData;
  insights: string[];
}

export const analyticsApi = {
  getDashboardAnalytics: async (
    range: string = '30d',
    from?: string,
    to?: string
  ): Promise<DashboardAnalyticsResponse> => {
    const token = getAuthToken();
    let url = `${API_URL}/v1/analytics/dashboard?range=${range}`;
    if (range === 'custom' && from && to) {
      url += `&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
    }

    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to fetch analytics');
    }

    return response.json();
  },

  exportCsvReport: async (range: string = '30d', from?: string, to?: string): Promise<void> => {
    const token = getAuthToken();
    let url = `${API_URL}/v1/analytics/export?range=${range}`;
    if (range === 'custom' && from && to) {
      url += `&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
    }

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to export CSV report');
    }

    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `bizmate-analytics-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(downloadUrl);
  },
};
