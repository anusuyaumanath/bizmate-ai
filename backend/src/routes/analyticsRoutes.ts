import express from 'express';
import auth from '../middleware/auth';
import {
  getOverview,
  getRevenueSeries,
  getAppointmentSeries,
  getServicePerformance,
  getStaffPerformance,
  getCustomerAnalytics,
  getRetentionAnalytics,
  getBusiestTimes,
  getAiInsights,
  exportCsv,
  getDashboardAnalytics,
} from '../controllers/analyticsController';

const router = express.Router();

// Middleware
router.use(auth as any);

router.get('/dashboard', getDashboardAnalytics as any);
router.get('/overview', getOverview as any);
router.get('/revenue', getRevenueSeries as any);
router.get('/appointments', getAppointmentSeries as any);
router.get('/services', getServicePerformance as any);
router.get('/staff', getStaffPerformance as any);
router.get('/customers', getCustomerAnalytics as any);
router.get('/retention', getRetentionAnalytics as any);
router.get('/busiest-times', getBusiestTimes as any);
router.get('/insights', getAiInsights as any);
router.get('/export', exportCsv as any);

export default router;
