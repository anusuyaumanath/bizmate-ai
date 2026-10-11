import { Response } from 'express';
import mongoose from 'mongoose';
import Campaign, { AudienceType } from '../models/Campaign';
import Customer from '../models/Customer';
import Appointment from '../models/Appointment';
import Service from '../models/Service';
import { AuthRequest } from '../middleware/auth';

/**
 * Helper to calculate actual audience size dynamically from MongoDB
 */
const calculateAudienceCount = async (
  businessId: string,
  audienceType: AudienceType | string,
  serviceId?: string
): Promise<number> => {
  try {
    const now = new Date();

    if (audienceType === 'all') {
      return await Customer.countDocuments({ businessId });
    }

    if (audienceType === 'new') {
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      return await Customer.countDocuments({
        businessId,
        $or: [
          { createdAt: { $gte: thirtyDaysAgo } },
          { totalVisits: { $lte: 1 } },
        ],
      });
    }

    if (audienceType === 'repeat') {
      return await Customer.countDocuments({
        businessId,
        totalVisits: { $gte: 2 },
      });
    }

    if (audienceType === 'inactive30' || audienceType === 'inactive60' || audienceType === 'inactive90') {
      const days = audienceType === 'inactive30' ? 30 : audienceType === 'inactive60' ? 60 : 90;
      const cutoffDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

      // Customers with lastVisit or lastVisitDate before cutoff OR created before cutoff with no recorded visits
      return await Customer.countDocuments({
        businessId,
        $or: [
          { lastVisitDate: { $lte: cutoffDate } },
          { lastVisit: { $lte: cutoffDate } },
          {
            lastVisitDate: { $exists: false },
            lastVisit: { $exists: false },
            createdAt: { $lte: cutoffDate },
          },
        ],
      });
    }

    if (audienceType === 'service' && serviceId) {
      // Find service to match serviceId
      const targetService = await Service.findOne({ _id: serviceId, businessId });
      if (!targetService) return 0;

      const customerIds = await Appointment.distinct('customerId', {
        businessId,
        serviceId: targetService._id,
      });

      return customerIds.length;
    }

    return await Customer.countDocuments({ businessId });
  } catch (err) {
    console.error('Error calculating audience count:', err);
    return 0;
  }
};

// GET /api/v1/campaigns
export const getCampaigns = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const { status, search, sort } = req.query;

    const query: any = { businessId };

    if (status && status !== 'all') {
      query.status = status;
    }

    if (search && typeof search === 'string' && search.trim()) {
      query.name = { $regex: search.trim(), $options: 'i' };
    }

    let sortOption: any = { createdAt: -1 };
    if (sort === 'oldest') {
      sortOption = { createdAt: 1 };
    } else if (sort === 'status') {
      sortOption = { status: 1, createdAt: -1 };
    }

    const campaigns = await Campaign.find(query)
      .populate('serviceId', 'name category price')
      .sort(sortOption);

    res.json(campaigns);
  } catch (err: any) {
    console.error('Error fetching campaigns:', err);
    res.status(500).json({ message: 'Failed to fetch campaigns' });
  }
};

// GET /api/v1/campaigns/stats
export const getCampaignStats = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;

    const stats = await Campaign.aggregate([
      { $match: { businessId: new mongoose.Types.ObjectId(businessId) } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const result = {
      total: 0,
      draft: 0,
      scheduled: 0,
      active: 0,
      completed: 0,
      cancelled: 0,
    };

    stats.forEach((item) => {
      const statusKey = item._id as keyof typeof result;
      if (statusKey in result) {
        result[statusKey] = item.count;
      }
    });

    result.total = result.draft + result.scheduled + result.active + result.completed + result.cancelled;

    res.json(result);
  } catch (err: any) {
    console.error('Error fetching campaign stats:', err);
    res.status(500).json({ message: 'Failed to fetch campaign stats' });
  }
};

// GET /api/v1/campaigns/audience-count
export const getAudienceCount = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const { audienceType, serviceId } = req.query;

    if (!audienceType || typeof audienceType !== 'string') {
      return res.status(400).json({ message: 'audienceType is required' });
    }

    const count = await calculateAudienceCount(
      businessId,
      audienceType,
      typeof serviceId === 'string' ? serviceId : undefined
    );

    res.json({ count });
  } catch (err: any) {
    console.error('Error calculating audience count:', err);
    res.status(500).json({ message: 'Failed to calculate audience count' });
  }
};

// GET /api/v1/campaigns/opportunities
export const getMarketingOpportunities = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const totalCustomers = await Customer.countDocuments({ businessId });

    if (totalCustomers === 0) {
      return res.json({ opportunities: [] });
    }

    const opportunities = [];

    // 1. Inactive 60+ days
    const inactive60Count = await calculateAudienceCount(businessId, 'inactive60');
    if (inactive60Count > 0) {
      opportunities.push({
        id: 'inactive_60',
        title: `${inactive60Count} clients haven't visited in 60+ days`,
        description: 'Re-engage lost clients with a personalized return offer before they churn.',
        campaignType: 'reengagement',
        audienceType: 'inactive60',
        recommendedAction: 'Create Re-engagement Campaign',
      });
    }

    // 2. Inactive 30+ days (Approaching return interval)
    const inactive30Count = await calculateAudienceCount(businessId, 'inactive30');
    if (inactive30Count > 0 && inactive30Count !== inactive60Count) {
      opportunities.push({
        id: 'inactive_30',
        title: `${inactive30Count} clients are approaching their typical return interval`,
        description: 'Send a gentle reminder to clients due for a haircut, coloring, or touch-up.',
        campaignType: 'reengagement',
        audienceType: 'inactive30',
        recommendedAction: 'Send Reminder Campaign',
      });
    }

    // 3. Most Booked Service
    const topServices = await Appointment.aggregate([
      { $match: { businessId: new mongoose.Types.ObjectId(businessId), status: { $ne: 'Cancelled' } } },
      { $group: { _id: '$serviceId', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 1 },
    ]);

    if (topServices.length > 0 && topServices[0]._id) {
      const topServiceId = topServices[0]._id;
      const matchingService = await Service.findOne({ businessId, _id: topServiceId });

      if (matchingService) {
        opportunities.push({
          id: 'top_service',
          title: `"${matchingService.name}" is your most booked service`,
          description: 'Capitalize on popularity by promoting complimentary add-ons or package upgrades.',
          campaignType: 'service_promo',
          audienceType: 'all',
          serviceId: matchingService._id,
          recommendedAction: 'Promote Top Service',
        });
      }
    }

    // 4. Low Activity Day
    const dayStats = await Appointment.aggregate([
      { $match: { businessId: new mongoose.Types.ObjectId(businessId), status: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: { $dayOfWeek: '$date' },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: 1 } },
      { $limit: 1 },
    ]);

    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    if (dayStats.length > 0 && dayStats[0]._id) {
      const dayName = daysOfWeek[dayStats[0]._id - 1] || 'Tuesday';
      opportunities.push({
        id: 'low_activity_day',
        title: `${dayName}s have lower appointment activity`,
        description: `Boost bookings on slow ${dayName}s with a special mid-week promotional incentive.`,
        campaignType: 'festival',
        audienceType: 'all',
        recommendedAction: `Promote ${dayName} Special`,
      });
    }

    res.json({ opportunities });
  } catch (err: any) {
    console.error('Error fetching marketing opportunities:', err);
    res.status(500).json({ message: 'Failed to fetch marketing opportunities' });
  }
};

// GET /api/v1/campaigns/:id
export const getCampaignById = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const campaign = await Campaign.findOne({ _id: req.params.id, businessId }).populate('serviceId', 'name category price');

    if (!campaign) {
      return res.status(404).json({ message: 'Campaign not found' });
    }

    res.json(campaign);
  } catch (err: any) {
    console.error('Error fetching campaign:', err);
    res.status(500).json({ message: 'Failed to fetch campaign' });
  }
};

// POST /api/v1/campaigns
export const createCampaign = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const userId = req.user!.id;

    const {
      name,
      type,
      audienceType,
      serviceId,
      offerType,
      offerValue,
      goal,
      tone,
      title,
      message,
      callToAction,
      status,
      scheduledAt,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Campaign name is required' });
    }

    if (!type) {
      return res.status(400).json({ message: 'Campaign type is required' });
    }

    if (!audienceType) {
      return res.status(400).json({ message: 'Audience type is required' });
    }

    if (!message || !message.trim()) {
      return res.status(400).json({ message: 'Campaign message is required' });
    }

    // Dynamic server-side audience count calculation
    const computedAudienceCount = await calculateAudienceCount(businessId, audienceType, serviceId);

    const initialStatus = status === 'scheduled' ? 'scheduled' : 'draft';

    if (initialStatus === 'scheduled') {
      if (!scheduledAt || new Date(scheduledAt).getTime() <= Date.now()) {
        return res.status(400).json({ message: 'Scheduled time must be a future date and time' });
      }
    }

    const campaign = new Campaign({
      businessId,
      name: name.trim(),
      type,
      audienceType,
      serviceId: serviceId || undefined,
      audienceCount: computedAudienceCount,
      offerType: offerType || 'none',
      offerValue: offerValue || '',
      goal: goal || '',
      tone: tone || 'Friendly',
      title: title || '',
      message: message.trim(),
      callToAction: callToAction || '',
      status: initialStatus,
      scheduledAt: initialStatus === 'scheduled' ? new Date(scheduledAt) : undefined,
      createdBy: userId,
    });

    await campaign.save();

    res.status(201).json({ message: 'Campaign created successfully', campaign });
  } catch (err: any) {
    console.error('Error creating campaign:', err);
    res.status(500).json({ message: err.message || 'Failed to create campaign' });
  }
};

// PUT /api/v1/campaigns/:id
export const updateCampaign = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const campaign = await Campaign.findOne({ _id: req.params.id, businessId });

    if (!campaign) {
      return res.status(404).json({ message: 'Campaign not found' });
    }

    if (campaign.status === 'completed' || campaign.status === 'cancelled') {
      return res.status(400).json({ message: `Cannot update a campaign with status '${campaign.status}'` });
    }

    const {
      name,
      type,
      audienceType,
      serviceId,
      offerType,
      offerValue,
      goal,
      tone,
      title,
      message,
      callToAction,
      status,
      scheduledAt,
    } = req.body;

    if (name) campaign.name = name.trim();
    if (type) campaign.type = type;
    if (offerType) campaign.offerType = offerType;
    if (offerValue !== undefined) campaign.offerValue = offerValue;
    if (goal !== undefined) campaign.goal = goal;
    if (tone) campaign.tone = tone;
    if (title !== undefined) campaign.title = title;
    if (message) campaign.message = message.trim();
    if (callToAction !== undefined) campaign.callToAction = callToAction;

    if (audienceType || serviceId !== undefined) {
      if (audienceType) campaign.audienceType = audienceType;
      if (serviceId !== undefined) campaign.serviceId = serviceId || undefined;
      campaign.audienceCount = await calculateAudienceCount(businessId, campaign.audienceType, campaign.serviceId?.toString());
    }

    if (status) {
      if (status === 'scheduled') {
        const scheduleDate = scheduledAt ? new Date(scheduledAt) : campaign.scheduledAt;
        if (!scheduleDate || scheduleDate.getTime() <= Date.now()) {
          return res.status(400).json({ message: 'Scheduled time must be in the future' });
        }
        campaign.status = 'scheduled';
        campaign.scheduledAt = scheduleDate;
      } else if (['draft', 'active', 'completed', 'cancelled'].includes(status)) {
        campaign.status = status as any;
      }
    }

    await campaign.save();

    res.json({ message: 'Campaign updated successfully', campaign });
  } catch (err: any) {
    console.error('Error updating campaign:', err);
    res.status(500).json({ message: 'Failed to update campaign' });
  }
};

// DELETE /api/v1/campaigns/:id
export const deleteCampaign = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const campaign = await Campaign.findOne({ _id: req.params.id, businessId });

    if (!campaign) {
      return res.status(404).json({ message: 'Campaign not found' });
    }

    if (campaign.status !== 'draft') {
      return res.status(400).json({ message: 'Only draft campaigns can be deleted. Cancel the campaign instead.' });
    }

    await Campaign.deleteOne({ _id: req.params.id, businessId });

    res.json({ message: 'Draft campaign deleted successfully' });
  } catch (err: any) {
    console.error('Error deleting campaign:', err);
    res.status(500).json({ message: 'Failed to delete campaign' });
  }
};

// POST /api/v1/campaigns/:id/cancel
export const cancelCampaign = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const campaign = await Campaign.findOne({ _id: req.params.id, businessId });

    if (!campaign) {
      return res.status(404).json({ message: 'Campaign not found' });
    }

    if (campaign.status === 'cancelled') {
      return res.status(400).json({ message: 'Campaign is already cancelled' });
    }

    if (campaign.status === 'completed') {
      return res.status(400).json({ message: 'Completed campaigns cannot be cancelled' });
    }

    campaign.status = 'cancelled';
    await campaign.save();

    res.json({ message: 'Campaign cancelled successfully', campaign });
  } catch (err: any) {
    console.error('Error cancelling campaign:', err);
    res.status(500).json({ message: 'Failed to cancel campaign' });
  }
};

// POST /api/v1/campaigns/:id/schedule
export const scheduleCampaign = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const { scheduledAt } = req.body;

    const campaign = await Campaign.findOne({ _id: req.params.id, businessId });

    if (!campaign) {
      return res.status(404).json({ message: 'Campaign not found' });
    }

    if (campaign.status === 'cancelled' || campaign.status === 'completed') {
      return res.status(400).json({ message: `Cannot schedule a ${campaign.status} campaign` });
    }

    if (!scheduledAt || new Date(scheduledAt).getTime() <= Date.now()) {
      return res.status(400).json({ message: 'Schedule date and time must be in the future' });
    }

    campaign.status = 'scheduled';
    campaign.scheduledAt = new Date(scheduledAt);
    await campaign.save();

    res.json({ message: 'Campaign scheduled successfully', campaign });
  } catch (err: any) {
    console.error('Error scheduling campaign:', err);
    res.status(500).json({ message: 'Failed to schedule campaign' });
  }
};
