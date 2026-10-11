import { Response } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../middleware/auth';
import Appointment from '../models/Appointment';
import Customer from '../models/Customer';
import Service from '../models/Service';
import Staff from '../models/Staff';

// Helper to calculate start & end dates from query parameters
const getDateRange = (req: AuthRequest) => {
  const { range = '30d', from, to } = req.query;

  let endDate = new Date();
  let startDate = new Date();

  if (range === 'custom' && from && to) {
    startDate = new Date(from as string);
    endDate = new Date(to as string);
    endDate.setHours(23, 59, 59, 999);
  } else if (range === '7d') {
    startDate.setDate(endDate.getDate() - 7);
    startDate.setHours(0, 0, 0, 0);
  } else if (range === '90d') {
    startDate.setDate(endDate.getDate() - 90);
    startDate.setHours(0, 0, 0, 0);
  } else if (range === 'year') {
    startDate = new Date(endDate.getFullYear(), 0, 1);
    startDate.setHours(0, 0, 0, 0);
  } else {
    // Default 30d
    startDate.setDate(endDate.getDate() - 30);
    startDate.setHours(0, 0, 0, 0);
  }

  // Calculate prior period for comparison
  const durationMs = endDate.getTime() - startDate.getTime();
  const prevEndDate = new Date(startDate.getTime() - 1);
  const prevStartDate = new Date(prevEndDate.getTime() - durationMs);

  return { startDate, endDate, prevStartDate, prevEndDate, range };
};

// GET /api/v1/analytics/overview
export const getOverview = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = new mongoose.Types.ObjectId(req.user!.businessId);
    const { startDate, endDate, prevStartDate, prevEndDate } = getDateRange(req);

    // Current period metrics
    const currentStats = await Appointment.aggregate([
      {
        $match: {
          businessId,
          date: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: null,
          totalAppointments: { $sum: 1 },
          completedAppointments: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
          },
          cancelledAppointments: {
            $sum: { $cond: [{ $eq: ['$status', 'Cancelled'] }, 1, 0] },
          },
          totalRevenue: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, '$price', 0] },
          },
        },
      },
    ]);

    // Previous period metrics for comparison
    const prevStats = await Appointment.aggregate([
      {
        $match: {
          businessId,
          date: { $gte: prevStartDate, $lte: prevEndDate },
        },
      },
      {
        $group: {
          _id: null,
          totalAppointments: { $sum: 1 },
          completedAppointments: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
          },
          cancelledAppointments: {
            $sum: { $cond: [{ $eq: ['$status', 'Cancelled'] }, 1, 0] },
          },
          totalRevenue: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, '$price', 0] },
          },
        },
      },
    ]);

    // Customer metrics
    const newCustomersCurrent = await Customer.countDocuments({
      businessId,
      createdAt: { $gte: startDate, $lte: endDate },
    });

    const newCustomersPrev = await Customer.countDocuments({
      businessId,
      createdAt: { $gte: prevStartDate, $lte: prevEndDate },
    });

    const repeatCustomers = await Customer.countDocuments({
      businessId,
      totalVisits: { $gt: 1 },
    });

    const cur = currentStats[0] || {
      totalAppointments: 0,
      completedAppointments: 0,
      cancelledAppointments: 0,
      totalRevenue: 0,
    };

    const prev = prevStats[0] || {
      totalAppointments: 0,
      completedAppointments: 0,
      cancelledAppointments: 0,
      totalRevenue: 0,
    };

    const curCancellationRate = cur.totalAppointments > 0 
      ? Number(((cur.cancelledAppointments / cur.totalAppointments) * 100).toFixed(1))
      : 0;

    const prevCancellationRate = prev.totalAppointments > 0 
      ? Number(((prev.cancelledAppointments / prev.totalAppointments) * 100).toFixed(1))
      : 0;

    const hasPrevData = prev.totalAppointments > 0 || prev.totalRevenue > 0 || newCustomersPrev > 0;

    res.json({
      startDate,
      endDate,
      hasPrevData,
      metrics: {
        revenue: {
          current: cur.totalRevenue,
          previous: prev.totalRevenue,
          changePct: prev.totalRevenue > 0 ? Number((((cur.totalRevenue - prev.totalRevenue) / prev.totalRevenue) * 100).toFixed(1)) : null,
        },
        totalAppointments: {
          current: cur.totalAppointments,
          previous: prev.totalAppointments,
          changePct: prev.totalAppointments > 0 ? Number((((cur.totalAppointments - prev.totalAppointments) / prev.totalAppointments) * 100).toFixed(1)) : null,
        },
        completedAppointments: {
          current: cur.completedAppointments,
          previous: prev.completedAppointments,
          changePct: prev.completedAppointments > 0 ? Number((((cur.completedAppointments - prev.completedAppointments) / prev.completedAppointments) * 100).toFixed(1)) : null,
        },
        newCustomers: {
          current: newCustomersCurrent,
          previous: newCustomersPrev,
          changePct: newCustomersPrev > 0 ? Number((((newCustomersCurrent - newCustomersPrev) / newCustomersPrev) * 100).toFixed(1)) : null,
        },
        repeatCustomers: {
          current: repeatCustomers,
        },
        cancellationRate: {
          current: curCancellationRate,
          previous: prevCancellationRate,
          changePct: prevCancellationRate > 0 ? Number((curCancellationRate - prevCancellationRate).toFixed(1)) : null,
        },
      },
    });
  } catch (err: any) {
    console.error('Error fetching overview analytics:', err);
    res.status(500).json({ message: 'Failed to fetch overview analytics' });
  }
};

// GET /api/v1/analytics/revenue
export const getRevenueSeries = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = new mongoose.Types.ObjectId(req.user!.businessId);
    const { startDate, endDate } = getDateRange(req);

    const diffDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24));
    let dateFormat = '%Y-%m-%d';
    if (diffDays > 90) {
      dateFormat = '%Y-%m';
    }

    const revenueData = await Appointment.aggregate([
      {
        $match: {
          businessId,
          date: { $gte: startDate, $lte: endDate },
          status: 'Completed',
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$date' } },
          revenue: { $sum: '$price' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      startDate,
      endDate,
      grouping: diffDays > 90 ? 'monthly' : 'daily',
      series: revenueData.map(item => ({
        date: item._id,
        revenue: item.revenue,
        completedAppointments: item.count,
      })),
    });
  } catch (err: any) {
    console.error('Error fetching revenue series:', err);
    res.status(500).json({ message: 'Failed to fetch revenue series' });
  }
};

// GET /api/v1/analytics/appointments
export const getAppointmentSeries = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = new mongoose.Types.ObjectId(req.user!.businessId);
    const { startDate, endDate } = getDateRange(req);

    const appointmentStats = await Appointment.aggregate([
      {
        $match: {
          businessId,
          date: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const statusCounts: Record<string, number> = {
      Completed: 0,
      Confirmed: 0,
      Pending: 0,
      Cancelled: 0,
      'No-show': 0,
    };

    let totalBookings = 0;
    appointmentStats.forEach(item => {
      statusCounts[item._id] = item.count;
      totalBookings += item.count;
    });

    const seriesData = await Appointment.aggregate([
      {
        $match: {
          businessId,
          date: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            status: '$status',
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.date': 1 } },
    ]);

    res.json({
      summary: {
        totalBookings,
        completed: statusCounts.Completed,
        confirmed: statusCounts.Confirmed,
        pending: statusCounts.Pending,
        cancelled: statusCounts.Cancelled,
        noshow: statusCounts['No-show'],
      },
      series: seriesData.map(item => ({
        date: item._id.date,
        status: item._id.status,
        count: item.count,
      })),
    });
  } catch (err: any) {
    console.error('Error fetching appointment analytics:', err);
    res.status(500).json({ message: 'Failed to fetch appointment analytics' });
  }
};

// GET /api/v1/analytics/services
export const getServicePerformance = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = new mongoose.Types.ObjectId(req.user!.businessId);
    const { startDate, endDate } = getDateRange(req);

    const totalBookingsCount = await Appointment.countDocuments({
      businessId,
      date: { $gte: startDate, $lte: endDate },
    });

    const serviceStats = await Appointment.aggregate([
      {
        $match: {
          businessId,
          date: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: '$serviceId',
          bookings: { $sum: 1 },
          completedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
          },
          revenue: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, '$price', 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'services',
          localField: '_id',
          foreignField: '_id',
          as: 'serviceInfo',
        },
      },
      { $unwind: { path: '$serviceInfo', preserveNullAndEmptyArrays: true } },
    ]);

    const result = serviceStats.map(item => ({
      serviceId: item._id,
      name: item.serviceInfo?.name || 'Unknown Service',
      category: item.serviceInfo?.category || 'General',
      bookings: item.bookings,
      completedCount: item.completedCount,
      revenue: item.revenue,
      percentageOfTotal: totalBookingsCount > 0 ? Number(((item.bookings / totalBookingsCount) * 100).toFixed(1)) : 0,
    }));

    res.json({
      totalBookings: totalBookingsCount,
      services: result,
    });
  } catch (err: any) {
    console.error('Error fetching service performance:', err);
    res.status(500).json({ message: 'Failed to fetch service performance' });
  }
};

// GET /api/v1/analytics/staff
export const getStaffPerformance = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = new mongoose.Types.ObjectId(req.user!.businessId);
    const { startDate, endDate } = getDateRange(req);

    const staffStats = await Appointment.aggregate([
      {
        $match: {
          businessId,
          date: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: '$staffId',
          appointments: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
          },
          cancelled: {
            $sum: { $cond: [{ $eq: ['$status', 'Cancelled'] }, 1, 0] },
          },
          revenue: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, '$price', 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'staffs',
          localField: '_id',
          foreignField: '_id',
          as: 'staffInfo',
        },
      },
      { $unwind: { path: '$staffInfo', preserveNullAndEmptyArrays: true } },
    ]);

    // Also get all staff members even if 0 appointments
    const allStaff = await Staff.find({ businessId, isActive: true });
    const staffMap = new Map();

    allStaff.forEach(s => {
      staffMap.set(s._id.toString(), {
        staffId: s._id,
        name: s.name,
        role: s.role,
        appointments: 0,
        completed: 0,
        cancelled: 0,
        revenue: 0,
        completionRate: 0,
      });
    });

    staffStats.forEach(item => {
      if (item._id) {
        const idStr = item._id.toString();
        const existing = staffMap.get(idStr) || {
          staffId: item._id,
          name: item.staffInfo?.name || 'Staff Member',
          role: item.staffInfo?.role || 'Staff',
        };
        const completionRate = item.appointments > 0 ? Number(((item.completed / item.appointments) * 100).toFixed(1)) : 0;

        staffMap.set(idStr, {
          ...existing,
          appointments: item.appointments,
          completed: item.completed,
          cancelled: item.cancelled,
          revenue: item.revenue,
          completionRate,
        });
      }
    });

    res.json({
      staff: Array.from(staffMap.values()),
    });
  } catch (err: any) {
    console.error('Error fetching staff performance:', err);
    res.status(500).json({ message: 'Failed to fetch staff performance' });
  }
};

// GET /api/v1/analytics/customers
export const getCustomerAnalytics = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = new mongoose.Types.ObjectId(req.user!.businessId);
    const { startDate, endDate } = getDateRange(req);

    const totalCustomers = await Customer.countDocuments({ businessId });
    const newCustomers = await Customer.countDocuments({
      businessId,
      createdAt: { $gte: startDate, $lte: endDate },
    });
    const returningCustomers = await Customer.countDocuments({
      businessId,
      totalVisits: { $gt: 1 },
    });

    const now = new Date();
    const d30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const d60 = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
    const d90 = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

    const inactive30 = await Customer.countDocuments({
      businessId,
      $or: [
        { lastVisit: { $exists: true, $lte: d30 } },
        { lastVisit: { $exists: false }, createdAt: { $lte: d30 } },
      ],
    });

    const inactive60 = await Customer.countDocuments({
      businessId,
      $or: [
        { lastVisit: { $exists: true, $lte: d60 } },
        { lastVisit: { $exists: false }, createdAt: { $lte: d60 } },
      ],
    });

    const inactive90 = await Customer.countDocuments({
      businessId,
      $or: [
        { lastVisit: { $exists: true, $lte: d90 } },
        { lastVisit: { $exists: false }, createdAt: { $lte: d90 } },
      ],
    });

    const aggregateCustomerStats = await Customer.aggregate([
      { $match: { businessId } },
      {
        $group: {
          _id: null,
          totalVisitsSum: { $sum: '$totalVisits' },
          totalSpendingSum: { $sum: '$totalSpending' },
        },
      },
    ]);

    const totals = aggregateCustomerStats[0] || { totalVisitsSum: 0, totalSpendingSum: 0 };
    const avgVisits = totalCustomers > 0 ? Number((totals.totalVisitsSum / totalCustomers).toFixed(1)) : 0;
    const avgSpend = totalCustomers > 0 ? Math.round(totals.totalSpendingSum / totalCustomers) : 0;

    // Customer growth over time
    const customerGrowth = await Customer.aggregate([
      { $match: { businessId, createdAt: { $gte: startDate, $lte: endDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          newCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      totalCustomers,
      newCustomers,
      returningCustomers,
      inactiveCustomers: {
        d30: inactive30,
        d60: inactive60,
        d90: inactive90,
      },
      avgVisitsPerCustomer: avgVisits,
      avgSpendPerCustomer: avgSpend,
      growthSeries: customerGrowth.map(g => ({
        date: g._id,
        count: g.newCount,
      })),
    });
  } catch (err: any) {
    console.error('Error fetching customer analytics:', err);
    res.status(500).json({ message: 'Failed to fetch customer analytics' });
  }
};

// GET /api/v1/analytics/retention
export const getRetentionAnalytics = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = new mongoose.Types.ObjectId(req.user!.businessId);

    const now = new Date();
    const d30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const d60 = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
    const d90 = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

    const total = await Customer.countDocuments({ businessId });

    const activeCustomers = await Customer.countDocuments({
      businessId,
      lastVisit: { $gt: d30 },
    });

    const d30Count = await Customer.countDocuments({
      businessId,
      $or: [
        { lastVisit: { $exists: true, $lte: d30 } },
        { lastVisit: { $exists: false }, createdAt: { $lte: d30 } },
      ],
    });

    const d60Count = await Customer.countDocuments({
      businessId,
      $or: [
        { lastVisit: { $exists: true, $lte: d60 } },
        { lastVisit: { $exists: false }, createdAt: { $lte: d60 } },
      ],
    });

    const d90Count = await Customer.countDocuments({
      businessId,
      $or: [
        { lastVisit: { $exists: true, $lte: d90 } },
        { lastVisit: { $exists: false }, createdAt: { $lte: d90 } },
      ],
    });

    res.json({
      totalCustomers: total,
      activeCustomers,
      atRiskCustomers: d30Count,
      inactive30Days: d30Count,
      inactive60Days: d60Count,
      inactive90Days: d90Count,
    });
  } catch (err: any) {
    console.error('Error fetching retention analytics:', err);
    res.status(500).json({ message: 'Failed to fetch retention analytics' });
  }
};

// GET /api/v1/analytics/busiest-times
export const getBusiestTimes = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = new mongoose.Types.ObjectId(req.user!.businessId);
    const { startDate, endDate } = getDateRange(req);

    const appointments = await Appointment.find({
      businessId,
      date: { $gte: startDate, $lte: endDate },
      status: { $ne: 'Cancelled' },
    });

    if (appointments.length < 3) {
      return res.json({
        hasEnoughData: false,
        message: 'Not enough appointment data yet.',
        busiestDay: null,
        busiestTimePeriod: null,
        leastBusyDay: null,
        heatmap: [],
      });
    }

    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayCounts = [0, 0, 0, 0, 0, 0, 0];
    
    // Time slot buckets: Morning (8-12), Afternoon (12-16), Evening (16-20)
    const timeBuckets: Record<string, number> = {
      'Morning (8 AM - 12 PM)': 0,
      'Afternoon (12 PM - 4 PM)': 0,
      'Evening (4 PM - 8 PM)': 0,
    };

    // Matrix: 7 days x 3 time slots
    const heatmapGrid: { day: string; morning: number; afternoon: number; evening: number }[] = dayNames.map(day => ({
      day,
      morning: 0,
      afternoon: 0,
      evening: 0,
    }));

    appointments.forEach(appt => {
      const d = new Date(appt.date);
      const dayIdx = d.getDay();
      dayCounts[dayIdx]++;

      let hour = 10;
      if (appt.startTime) {
        const parts = appt.startTime.split(':');
        if (parts.length >= 1) hour = parseInt(parts[0], 10);
      }

      let slotKey: 'morning' | 'afternoon' | 'evening' = 'morning';
      if (hour >= 12 && hour < 16) {
        slotKey = 'afternoon';
        timeBuckets['Afternoon (12 PM - 4 PM)']++;
      } else if (hour >= 16) {
        slotKey = 'evening';
        timeBuckets['Evening (4 PM - 8 PM)']++;
      } else {
        timeBuckets['Morning (8 AM - 12 PM)']++;
      }

      heatmapGrid[dayIdx][slotKey]++;
    });

    let maxDayIdx = 0;
    let minDayIdx = 0;
    for (let i = 1; i < 7; i++) {
      if (dayCounts[i] > dayCounts[maxDayIdx]) maxDayIdx = i;
      if (dayCounts[i] < dayCounts[minDayIdx]) minDayIdx = i;
    }

    let busiestSlot = 'Afternoon (12 PM - 4 PM)';
    let maxSlotCount = -1;
    Object.entries(timeBuckets).forEach(([slot, count]) => {
      if (count > maxSlotCount) {
        maxSlotCount = count;
        busiestSlot = slot;
      }
    });

    res.json({
      hasEnoughData: true,
      busiestDay: dayNames[maxDayIdx],
      busiestTimePeriod: busiestSlot,
      leastBusyDay: dayNames[minDayIdx],
      heatmap: heatmapGrid,
    });
  } catch (err: any) {
    console.error('Error fetching busiest times:', err);
    res.status(500).json({ message: 'Failed to fetch busiest times' });
  }
};

// GET /api/v1/analytics/insights
export const getAiInsights = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = new mongoose.Types.ObjectId(req.user!.businessId);

    const topServiceAgg = await Appointment.aggregate([
      { $match: { businessId, status: 'Completed' } },
      { $group: { _id: '$serviceId', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 1 },
      { $lookup: { from: 'services', localField: '_id', foreignField: '_id', as: 'service' } },
      { $unwind: '$service' },
    ]);

    const now = new Date();
    const d60 = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
    const inactive60Count = await Customer.countDocuments({
      businessId,
      $or: [
        { lastVisit: { $exists: true, $lte: d60 } },
        { lastVisit: { $exists: false }, createdAt: { $lte: d60 } },
      ],
    });

    const insights: string[] = [];

    if (topServiceAgg.length > 0) {
      const topName = topServiceAgg[0].service?.name;
      const count = topServiceAgg[0].count;
      insights.push(`"${topName}" is currently your most booked service with ${count} completed appointments.`);
    }

    if (inactive60Count > 0) {
      insights.push(`You have ${inactive60Count} customer(s) inactive for more than 60 days. Re-engaging them can boost repeat revenue.`);
    }

    // Revenue trend
    const d30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const d60Prev = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    const recentRev = await Appointment.aggregate([
      { $match: { businessId, date: { $gte: d30 }, status: 'Completed' } },
      { $group: { _id: null, total: { $sum: '$price' } } },
    ]);

    const prevRev = await Appointment.aggregate([
      { $match: { businessId, date: { $gte: d60Prev, $lt: d30 }, status: 'Completed' } },
      { $group: { _id: null, total: { $sum: '$price' } } },
    ]);

    const rCur = recentRev[0]?.total || 0;
    const rPrev = prevRev[0]?.total || 0;

    if (rPrev > 0) {
      const pct = (((rCur - rPrev) / rPrev) * 100).toFixed(1);
      if (Number(pct) >= 0) {
        insights.push(`Your completed appointment revenue increased by ${pct}% compared to the previous 30 days.`);
      } else {
        insights.push(`Your completed appointment revenue dipped by ${Math.abs(Number(pct))}% compared to the previous 30 days.`);
      }
    } else if (rCur > 0) {
      insights.push(`You generated ₹${rCur.toLocaleString('en-IN')} in completed appointment revenue over the last 30 days.`);
    }

    if (insights.length === 0) {
      insights.push('Book more appointments to unlock deeper automated business insights.');
    }

    res.json({ insights });
  } catch (err: any) {
    console.error('Error fetching AI insights:', err);
    res.status(500).json({ message: 'Failed to fetch AI insights' });
  }
};

// GET /api/v1/analytics/export
export const exportCsv = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = new mongoose.Types.ObjectId(req.user!.businessId);
    const { startDate, endDate } = getDateRange(req);

    const dailyStats = await Appointment.aggregate([
      {
        $match: {
          businessId,
          date: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          totalAppointments: { $sum: 1 },
          completedAppointments: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
          },
          cancelledAppointments: {
            $sum: { $cond: [{ $eq: ['$status', 'Cancelled'] }, 1, 0] },
          },
          revenue: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, '$price', 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    let csvContent = 'Date,Revenue (INR),Total Appointments,Completed Appointments,Cancelled Appointments\n';

    dailyStats.forEach(row => {
      csvContent += `${row._id},${row.revenue},${row.totalAppointments},${row.completedAppointments},${row.cancelledAppointments}\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=bizmate-analytics-${startDate.toISOString().split('T')[0]}-to-${endDate.toISOString().split('T')[0]}.csv`);
    res.send(csvContent);
  } catch (err: any) {
    console.error('Error exporting analytics CSV:', err);
    res.status(500).json({ message: 'Failed to export CSV report' });
  }
};

// GET /api/v1/analytics/dashboard (Unified endpoint for fast dashboard loading)
export const getDashboardAnalytics = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = new mongoose.Types.ObjectId(req.user!.businessId);
    const { startDate, endDate, prevStartDate, prevEndDate } = getDateRange(req);

    const [
      overviewData,
      revenueSeries,
      appointmentSeries,
      servicePerf,
      staffPerf,
      customerData,
      retentionData,
      busiestData,
      aiInsightsData
    ] = await Promise.all([
      // 1. Overview
      (async () => {
        const currentStats = await Appointment.aggregate([
          { $match: { businessId, date: { $gte: startDate, $lte: endDate } } },
          {
            $group: {
              _id: null,
              totalAppointments: { $sum: 1 },
              completedAppointments: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
              cancelledAppointments: { $sum: { $cond: [{ $eq: ['$status', 'Cancelled'] }, 1, 0] } },
              totalRevenue: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, '$price', 0] } },
            },
          },
        ]);
        const prevStats = await Appointment.aggregate([
          { $match: { businessId, date: { $gte: prevStartDate, $lte: prevEndDate } } },
          {
            $group: {
              _id: null,
              totalAppointments: { $sum: 1 },
              completedAppointments: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
              cancelledAppointments: { $sum: { $cond: [{ $eq: ['$status', 'Cancelled'] }, 1, 0] } },
              totalRevenue: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, '$price', 0] } },
            },
          },
        ]);
        const newCustomersCurrent = await Customer.countDocuments({ businessId, createdAt: { $gte: startDate, $lte: endDate } });
        const newCustomersPrev = await Customer.countDocuments({ businessId, createdAt: { $gte: prevStartDate, $lte: prevEndDate } });
        const repeatCustomers = await Customer.countDocuments({ businessId, totalVisits: { $gt: 1 } });

        const cur = currentStats[0] || { totalAppointments: 0, completedAppointments: 0, cancelledAppointments: 0, totalRevenue: 0 };
        const prev = prevStats[0] || { totalAppointments: 0, completedAppointments: 0, cancelledAppointments: 0, totalRevenue: 0 };

        const curCancellationRate = cur.totalAppointments > 0 ? Number(((cur.cancelledAppointments / cur.totalAppointments) * 100).toFixed(1)) : 0;
        const prevCancellationRate = prev.totalAppointments > 0 ? Number(((prev.cancelledAppointments / prev.totalAppointments) * 100).toFixed(1)) : 0;
        const hasPrevData = prev.totalAppointments > 0 || prev.totalRevenue > 0 || newCustomersPrev > 0;

        return {
          startDate,
          endDate,
          hasPrevData,
          metrics: {
            revenue: {
              current: cur.totalRevenue,
              previous: prev.totalRevenue,
              changePct: prev.totalRevenue > 0 ? Number((((cur.totalRevenue - prev.totalRevenue) / prev.totalRevenue) * 100).toFixed(1)) : null,
            },
            totalAppointments: {
              current: cur.totalAppointments,
              previous: prev.totalAppointments,
              changePct: prev.totalAppointments > 0 ? Number((((cur.totalAppointments - prev.totalAppointments) / prev.totalAppointments) * 100).toFixed(1)) : null,
            },
            completedAppointments: {
              current: cur.completedAppointments,
              previous: prev.completedAppointments,
              changePct: prev.completedAppointments > 0 ? Number((((cur.completedAppointments - prev.completedAppointments) / prev.completedAppointments) * 100).toFixed(1)) : null,
            },
            newCustomers: {
              current: newCustomersCurrent,
              previous: newCustomersPrev,
              changePct: newCustomersPrev > 0 ? Number((((newCustomersCurrent - newCustomersPrev) / newCustomersPrev) * 100).toFixed(1)) : null,
            },
            repeatCustomers: {
              current: repeatCustomers,
            },
            cancellationRate: {
              current: curCancellationRate,
              previous: prevCancellationRate,
              changePct: prevCancellationRate > 0 ? Number((curCancellationRate - prevCancellationRate).toFixed(1)) : null,
            },
          },
        };
      })(),

      // 2. Revenue Series
      (async () => {
        const diffDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24));
        const dateFormat = diffDays > 90 ? '%Y-%m' : '%Y-%m-%d';
        const data = await Appointment.aggregate([
          { $match: { businessId, date: { $gte: startDate, $lte: endDate }, status: 'Completed' } },
          { $group: { _id: { $dateToString: { format: dateFormat, date: '$date' } }, revenue: { $sum: '$price' }, count: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ]);
        return data.map(item => ({ date: item._id, revenue: item.revenue, completedAppointments: item.count }));
      })(),

      // 3. Appointment Series & Summary
      (async () => {
        const stats = await Appointment.aggregate([
          { $match: { businessId, date: { $gte: startDate, $lte: endDate } } },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]);
        const counts: Record<string, number> = { Completed: 0, Confirmed: 0, Pending: 0, Cancelled: 0, 'No-show': 0 };
        let total = 0;
        stats.forEach(s => { counts[s._id] = s.count; total += s.count; });
        return {
          totalBookings: total,
          completed: counts.Completed,
          confirmed: counts.Confirmed,
          pending: counts.Pending,
          cancelled: counts.Cancelled,
          noshow: counts['No-show'],
        };
      })(),

      // 4. Services
      (async () => {
        const totalBookingsCount = await Appointment.countDocuments({ businessId, date: { $gte: startDate, $lte: endDate } });
        const serviceStats = await Appointment.aggregate([
          { $match: { businessId, date: { $gte: startDate, $lte: endDate } } },
          {
            $group: {
              _id: '$serviceId',
              bookings: { $sum: 1 },
              completedCount: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
              revenue: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, '$price', 0] } },
            },
          },
          { $lookup: { from: 'services', localField: '_id', foreignField: '_id', as: 'serviceInfo' } },
          { $unwind: { path: '$serviceInfo', preserveNullAndEmptyArrays: true } },
        ]);
        return serviceStats.map(s => ({
          serviceId: s._id,
          name: s.serviceInfo?.name || 'Unknown Service',
          category: s.serviceInfo?.category || 'General',
          bookings: s.bookings,
          completedCount: s.completedCount,
          revenue: s.revenue,
          percentageOfTotal: totalBookingsCount > 0 ? Number(((s.bookings / totalBookingsCount) * 100).toFixed(1)) : 0,
        }));
      })(),

      // 5. Staff
      (async () => {
        const staffStats = await Appointment.aggregate([
          { $match: { businessId, date: { $gte: startDate, $lte: endDate } } },
          {
            $group: {
              _id: '$staffId',
              appointments: { $sum: 1 },
              completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
              cancelled: { $sum: { $cond: [{ $eq: ['$status', 'Cancelled'] }, 1, 0] } },
              revenue: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, '$price', 0] } },
            },
          },
          { $lookup: { from: 'staffs', localField: '_id', foreignField: '_id', as: 'staffInfo' } },
          { $unwind: { path: '$staffInfo', preserveNullAndEmptyArrays: true } },
        ]);
        const allStaff = await Staff.find({ businessId, isActive: true });
        const map = new Map();
        allStaff.forEach(st => {
          map.set(st._id.toString(), { staffId: st._id, name: st.name, role: st.role, appointments: 0, completed: 0, cancelled: 0, revenue: 0, completionRate: 0 });
        });
        staffStats.forEach(item => {
          if (item._id) {
            const idStr = item._id.toString();
            const existing = map.get(idStr) || { staffId: item._id, name: item.staffInfo?.name || 'Staff Member', role: item.staffInfo?.role || 'Staff' };
            map.set(idStr, {
              ...existing,
              appointments: item.appointments,
              completed: item.completed,
              cancelled: item.cancelled,
              revenue: item.revenue,
              completionRate: item.appointments > 0 ? Number(((item.completed / item.appointments) * 100).toFixed(1)) : 0,
            });
          }
        });
        return Array.from(map.values());
      })(),

      // 6. Customers
      (async () => {
        const total = await Customer.countDocuments({ businessId });
        const newCust = await Customer.countDocuments({ businessId, createdAt: { $gte: startDate, $lte: endDate } });
        const retCust = await Customer.countDocuments({ businessId, totalVisits: { $gt: 1 } });
        const agg = await Customer.aggregate([
          { $match: { businessId } },
          { $group: { _id: null, visits: { $sum: '$totalVisits' }, spend: { $sum: '$totalSpending' } } },
        ]);
        const sumObj = agg[0] || { visits: 0, spend: 0 };
        return {
          totalCustomers: total,
          newCustomers: newCust,
          returningCustomers: retCust,
          avgVisitsPerCustomer: total > 0 ? Number((sumObj.visits / total).toFixed(1)) : 0,
          avgSpendPerCustomer: total > 0 ? Math.round(sumObj.spend / total) : 0,
        };
      })(),

      // 7. Retention
      (async () => {
        const now = new Date();
        const d30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const d60 = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
        const d90 = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

        const total = await Customer.countDocuments({ businessId });
        const active = await Customer.countDocuments({ businessId, lastVisit: { $gt: d30 } });
        const d30Count = await Customer.countDocuments({ businessId, $or: [{ lastVisit: { $exists: true, $lte: d30 } }, { lastVisit: { $exists: false }, createdAt: { $lte: d30 } }] });
        const d60Count = await Customer.countDocuments({ businessId, $or: [{ lastVisit: { $exists: true, $lte: d60 } }, { lastVisit: { $exists: false }, createdAt: { $lte: d60 } }] });
        const d90Count = await Customer.countDocuments({ businessId, $or: [{ lastVisit: { $exists: true, $lte: d90 } }, { lastVisit: { $exists: false }, createdAt: { $lte: d90 } }] });

        return {
          totalCustomers: total,
          activeCustomers: active,
          atRiskCustomers: d30Count,
          inactive30Days: d30Count,
          inactive60Days: d60Count,
          inactive90Days: d90Count,
        };
      })(),

      // 8. Busiest Times
      (async () => {
        const appts = await Appointment.find({ businessId, date: { $gte: startDate, $lte: endDate }, status: { $ne: 'Cancelled' } });
        if (appts.length < 3) {
          return { hasEnoughData: false, message: 'Not enough appointment data yet.', busiestDay: null, busiestTimePeriod: null, leastBusyDay: null, heatmap: [] };
        }
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dayCounts = [0, 0, 0, 0, 0, 0, 0];
        const timeBuckets: Record<string, number> = { 'Morning (8 AM - 12 PM)': 0, 'Afternoon (12 PM - 4 PM)': 0, 'Evening (4 PM - 8 PM)': 0 };
        const grid = dayNames.map(day => ({ day, morning: 0, afternoon: 0, evening: 0 }));

        appts.forEach(a => {
          const d = new Date(a.date);
          const dayIdx = d.getDay();
          dayCounts[dayIdx]++;
          let hour = 10;
          if (a.startTime) {
            const p = a.startTime.split(':');
            if (p.length >= 1) hour = parseInt(p[0], 10);
          }
          let slotKey: 'morning' | 'afternoon' | 'evening' = 'morning';
          if (hour >= 12 && hour < 16) {
            slotKey = 'afternoon';
            timeBuckets['Afternoon (12 PM - 4 PM)']++;
          } else if (hour >= 16) {
            slotKey = 'evening';
            timeBuckets['Evening (4 PM - 8 PM)']++;
          } else {
            timeBuckets['Morning (8 AM - 12 PM)']++;
          }
          grid[dayIdx][slotKey]++;
        });

        let maxD = 0, minD = 0;
        for (let i = 1; i < 7; i++) {
          if (dayCounts[i] > dayCounts[maxD]) maxD = i;
          if (dayCounts[i] < dayCounts[minD]) minD = i;
        }

        let busiestSlot = 'Afternoon (12 PM - 4 PM)', maxCount = -1;
        Object.entries(timeBuckets).forEach(([s, c]) => {
          if (c > maxCount) { maxCount = c; busiestSlot = s; }
        });

        return {
          hasEnoughData: true,
          busiestDay: dayNames[maxD],
          busiestTimePeriod: busiestSlot,
          leastBusyDay: dayNames[minD],
          heatmap: grid,
        };
      })(),

      // 9. AI Insights
      (async () => {
        const topAgg = await Appointment.aggregate([
          { $match: { businessId, status: 'Completed' } },
          { $group: { _id: '$serviceId', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 1 },
          { $lookup: { from: 'services', localField: '_id', foreignField: '_id', as: 'service' } },
          { $unwind: '$service' },
        ]);
        const now = new Date();
        const d60 = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
        const inact = await Customer.countDocuments({
          businessId,
          $or: [{ lastVisit: { $exists: true, $lte: d60 } }, { lastVisit: { $exists: false }, createdAt: { $lte: d60 } }],
        });
        const list: string[] = [];
        if (topAgg.length > 0) {
          list.push(`"${topAgg[0].service?.name}" is currently your most booked service with ${topAgg[0].count} completed appointments.`);
        }
        if (inact > 0) {
          list.push(`You have ${inact} customer(s) inactive for more than 60 days. Re-engaging them can boost repeat revenue.`);
        }
        if (list.length === 0) {
          list.push('Book more appointments to unlock deeper automated business insights.');
        }
        return list;
      })()
    ]);

    res.json({
      overview: overviewData,
      revenueSeries,
      appointmentSeries,
      services: servicePerf,
      staff: staffPerf,
      customer: customerData,
      retention: retentionData,
      busiestTimes: busiestData,
      insights: aiInsightsData,
    });
  } catch (err: any) {
    console.error('Error fetching dashboard analytics:', err);
    res.status(500).json({ message: 'Failed to fetch dashboard analytics' });
  }
};
