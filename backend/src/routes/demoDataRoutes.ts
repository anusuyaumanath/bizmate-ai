import express from 'express';
import {
  seedDemoDataController,
  clearDemoDataController,
  getDemoDataStatusController,
} from '../controllers/demoDataController';

const router = express.Router();

router.get('/status', getDemoDataStatusController as any);
router.post('/seed', seedDemoDataController as any);
router.post('/clear', clearDemoDataController as any);

export default router;
