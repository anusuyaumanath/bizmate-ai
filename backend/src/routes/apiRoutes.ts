import express from 'express';
import auth from '../middleware/auth';
import { 
  getCustomers, createCustomer, updateCustomer, deleteCustomer,
  getServices, getServiceById, createService, updateService, deleteService,
  getStaff, getStaffById, getStaffAppointments, createStaff, updateStaff, deleteStaff,
  getAppointments, createAppointment, getAppointmentById, updateAppointment, deleteAppointment, checkAvailability,
  onboardingBatch
} from '../controllers/apiController';
import {
  handleChat,
  handleGenerateReply,
  handleGenerateReminder,
  handleReviewResponse,
  getRetentionCustomers,
  handleReengageCustomer,
  getBusinessInsights,
  handleGenerateCampaign
} from '../controllers/aiController';

import analyticsRoutes from './analyticsRoutes';
import settingsRoutes from './settingsRoutes';
import campaignRoutes from './campaignRoutes';
import demoDataRoutes from './demoDataRoutes';

const router = express.Router();

// Apply auth middleware to all routes below
router.use(auth as any);

router.use('/analytics', analyticsRoutes);
router.use('/settings', settingsRoutes);
router.use('/campaigns', campaignRoutes);
router.use('/demo-data', demoDataRoutes);

router.post('/onboarding', onboardingBatch as any);

// Customers
router.route('/customers').get(getCustomers as any).post(createCustomer as any);
router.route('/customers/:id').put(updateCustomer as any).delete(deleteCustomer as any);

// Services
router.route('/services').get(getServices as any).post(createService as any);
router.route('/services/:id')
  .get(getServiceById as any)
  .put(updateService as any)
  .delete(deleteService as any);

// Staff
router.route('/staff').get(getStaff as any).post(createStaff as any);
router.route('/staff/:id')
  .get(getStaffById as any)
  .put(updateStaff as any)
  .delete(deleteStaff as any);
router.get('/staff/:id/appointments', getStaffAppointments as any);

// Appointments & Scheduling
router.get('/appointments/availability', checkAvailability as any);
router.route('/appointments').get(getAppointments as any).post(createAppointment as any);
router.route('/appointments/:id')
  .get(getAppointmentById as any)
  .put(updateAppointment as any)
  .delete(deleteAppointment as any);

// AI Assistant & Retention Engine
router.post('/ai/chat', handleChat as any);
router.post('/ai/reply', handleGenerateReply as any);
router.post('/ai/reminder', handleGenerateReminder as any);
router.post('/ai/review-response', handleReviewResponse as any);
router.get('/ai/retention', getRetentionCustomers as any);
router.post('/ai/re-engage', handleReengageCustomer as any);
router.get('/ai/insights', getBusinessInsights as any);
router.post('/ai/campaign', handleGenerateCampaign as any);

export default router;

