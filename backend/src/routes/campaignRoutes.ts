import { Router } from 'express';
import auth from '../middleware/auth';
import {
  getCampaigns,
  getCampaignStats,
  getAudienceCount,
  getMarketingOpportunities,
  getCampaignById,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  cancelCampaign,
  scheduleCampaign,
} from '../controllers/campaignController';

const router = Router();

router.use(auth as any);

router.get('/stats', getCampaignStats as any);
router.get('/audience-count', getAudienceCount as any);
router.get('/opportunities', getMarketingOpportunities as any);

router.get('/', getCampaigns as any);
router.post('/', createCampaign as any);

router.get('/:id', getCampaignById as any);
router.put('/:id', updateCampaign as any);
router.delete('/:id', deleteCampaign as any);

router.post('/:id/cancel', cancelCampaign as any);
router.post('/:id/schedule', scheduleCampaign as any);

export default router;
