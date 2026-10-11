import express from 'express';
import auth from '../middleware/auth';
import {
  getSettings,
  updateBusinessProfile,
  updateWorkingHours,
  updateAppointmentSettings,
  updateNotificationSettings,
  updateAiPreferences,
  changePassword,
} from '../controllers/settingsController';

const router = express.Router();

// Apply auth middleware to all routes below
router.use(auth as any);

router.get('/', getSettings as any);
router.put('/profile', updateBusinessProfile as any);
router.put('/working-hours', updateWorkingHours as any);
router.put('/appointment-rules', updateAppointmentSettings as any);
router.put('/notifications', updateNotificationSettings as any);
router.put('/ai-preferences', updateAiPreferences as any);
router.post('/change-password', changePassword as any);

export default router;
