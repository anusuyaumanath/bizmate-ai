import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { aiService, getBusinessContext } from '../services/aiService';
import Customer from '../models/Customer';
import Appointment from '../models/Appointment';

// 1. Natural Language Chat
export const handleChat = async (req: AuthRequest, res: Response) => {
  try {
    const { prompt, history } = req.body;
    if (!prompt) {
      return res.status(400).json({ message: 'Prompt is required' });
    }

    const response = await aiService.generateChatResponse(req.user?.businessId, prompt, history || []);
    res.json(response);
  } catch (err: any) {
    console.error('AI Chat Error:', err);
    res.status(500).json({ message: 'Error processing AI request' });
  }
};

// 2. Customer Message Reply Generator
export const handleGenerateReply = async (req: AuthRequest, res: Response) => {
  try {
    const { message, tone, context } = req.body;
    if (!message) {
      return res.status(400).json({ message: 'Customer message is required' });
    }

    const response = await aiService.generateCustomerReply(req.user?.businessId, message, tone, context);
    res.json(response);
  } catch (err: any) {
    console.error('AI Reply Error:', err);
    res.status(500).json({ message: 'Error generating customer reply' });
  }
};

// 3. Appointment Reminder Generator
export const handleGenerateReminder = async (req: AuthRequest, res: Response) => {
  try {
    const { customerName, serviceName, date, time, staffName } = req.body;
    if (!customerName || !serviceName || !date || !time) {
      return res.status(400).json({ message: 'Missing appointment details for reminder' });
    }

    const response = await aiService.generateAppointmentReminder(req.user?.businessId, {
      customerName,
      serviceName,
      date,
      time,
      staffName
    });
    res.json(response);
  } catch (err: any) {
    console.error('AI Reminder Error:', err);
    res.status(500).json({ message: 'Error generating appointment reminder' });
  }
};

// 4. Review Response Generator
export const handleReviewResponse = async (req: AuthRequest, res: Response) => {
  try {
    const { reviewText, rating } = req.body;
    if (!reviewText) {
      return res.status(400).json({ message: 'Review text is required' });
    }

    const response = await aiService.generateReviewResponse(req.user?.businessId, reviewText, Number(rating || 5));
    res.json(response);
  } catch (err: any) {
    console.error('AI Review Response Error:', err);
    res.status(500).json({ message: 'Error generating review response' });
  }
};

// 5. Customer Retention Engine: Identify Inactive Customers
export const getRetentionCustomers = async (req: AuthRequest, res: Response) => {
  try {
    const { minDays } = req.query;
    const thresholdDays = Number(minDays) || 30;

    const customers = await Customer.find({ businessId: req.user?.businessId }).lean();
    const appointments = await Appointment.find({ businessId: req.user?.businessId })
      .populate('serviceId', 'name')
      .lean();

    const now = new Date();

    // Map appointments by customer
    const apptsByCustomer: Record<string, any[]> = {};
    appointments.forEach((a: any) => {
      const cId = a.customerId?.toString();
      if (cId) {
        if (!apptsByCustomer[cId]) apptsByCustomer[cId] = [];
        apptsByCustomer[cId].push(a);
      }
    });

    const analyzedCustomers = customers.map((c: any) => {
      const cAppts = apptsByCustomer[c._id.toString()] || [];
      const totalSpent = cAppts
        .filter((a: any) => a.status !== 'Cancelled')
        .reduce((sum: number, a: any) => sum + (a.price || 0), 0);

      // Determine favorite service
      const serviceFrequencies: Record<string, number> = {};
      cAppts.forEach((a: any) => {
        const sName = a.serviceId?.name;
        if (sName) {
          serviceFrequencies[sName] = (serviceFrequencies[sName] || 0) + 1;
        }
      });

      let favoriteService = '';
      let topFreq = 0;
      Object.entries(serviceFrequencies).forEach(([sName, freq]) => {
        if (freq > topFreq) {
          topFreq = freq;
          favoriteService = sName;
        }
      });

      // Calculate days since last visit
      let lastVisitDate: Date | null = c.lastVisit ? new Date(c.lastVisit) : null;
      if (!lastVisitDate && cAppts.length > 0) {
        const sorted = cAppts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        lastVisitDate = new Date(sorted[0].date);
      }

      let daysSinceLastVisit = 999;
      if (lastVisitDate) {
        const diffTime = Math.abs(now.getTime() - lastVisitDate.getTime());
        daysSinceLastVisit = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      }

      return {
        _id: c._id,
        name: c.name,
        phone: c.phone,
        email: c.email,
        totalVisits: c.totalVisits || cAppts.length,
        totalSpent,
        favoriteService: favoriteService || 'General Styling',
        lastVisitDate: lastVisitDate ? lastVisitDate.toISOString() : null,
        daysSinceLastVisit
      };
    });

    // Segment into 30+, 60+, 90+ cohorts
    const count30 = analyzedCustomers.filter(c => c.daysSinceLastVisit >= 30).length;
    const count60 = analyzedCustomers.filter(c => c.daysSinceLastVisit >= 60).length;
    const count90 = analyzedCustomers.filter(c => c.daysSinceLastVisit >= 90).length;

    const filtered = analyzedCustomers
      .filter(c => c.daysSinceLastVisit >= thresholdDays)
      .sort((a, b) => b.daysSinceLastVisit - a.daysSinceLastVisit);

    res.json({
      customers: filtered,
      count30,
      count60,
      count90,
      totalInactive: count30
    });
  } catch (err: any) {
    console.error('Retention Engine Error:', err);
    res.status(500).json({ message: 'Error analyzing customer retention' });
  }
};

// 6. Personalized Re-engagement Generator
export const handleReengageCustomer = async (req: AuthRequest, res: Response) => {
  try {
    const { name, daysSinceLastVisit, favoriteService } = req.body;
    if (!name) {
      return res.status(400).json({ message: 'Customer name is required' });
    }

    const response = await aiService.generateReengagementMessage(req.user?.businessId, {
      name,
      daysSinceLastVisit: Number(daysSinceLastVisit || 45),
      favoriteService
    });
    res.json(response);
  } catch (err: any) {
    console.error('AI Re-engage Error:', err);
    res.status(500).json({ message: 'Error generating re-engagement message' });
  }
};

// 7. Business AI Insights
export const getBusinessInsights = async (req: AuthRequest, res: Response) => {
  try {
    const context = await getBusinessContext(req.user?.businessId);
    const appointments = await Appointment.find({ businessId: req.user?.businessId }).populate('serviceId', 'name');

    const insights: Array<{ title: string; description: string; type: 'positive' | 'warning' | 'tip' }> = [];

    // 1. Most Booked Service
    if (context.mostBookedService && context.mostBookedService !== 'N/A') {
      insights.push({
        title: 'Top Performing Service',
        description: `"${context.mostBookedService}" is your most popular service. Creating combo packages around it can increase your average ticket size.`,
        type: 'positive'
      });
    }

    // 2. Inactive Customers Warning
    if (context.inactiveCustomersCount > 0) {
      insights.push({
        title: 'Customer Retention Opportunity',
        description: `You have ${context.inactiveCustomersCount} client(s) who haven't visited in 30+ days. A quick personalized check-in could recover lost revenue.`,
        type: 'warning'
      });
    } else {
      insights.push({
        title: 'High Customer Retention',
        description: `Your active client retention is strong with minimal lapsed customers.`,
        type: 'positive'
      });
    }

    // 3. Appointment Growth Tip
    insights.push({
      title: 'Smart Scheduling Tip',
      description: `Mid-week afternoons typically have higher slot availability. Consider launching a "Wednesday Glow Hour" with a 10% discount to fill open slots.`,
      type: 'tip'
    });

    res.json({
      businessName: context.businessName,
      insights,
      stats: {
        totalCustomers: context.totalCustomers,
        activeServices: context.services.length,
        activeStaff: context.staff.length,
        mostBookedService: context.mostBookedService,
        inactiveCustomers: context.inactiveCustomersCount
      }
    });
  } catch (err: any) {
    console.error('Insights Error:', err);
    res.status(500).json({ message: 'Error computing business insights' });
  }
};

// 8. Promotional Campaign Generator
export const handleGenerateCampaign = async (req: AuthRequest, res: Response) => {
  try {
    const { campaignType, targetService, discountPercent, notes } = req.body;
    if (!campaignType) {
      return res.status(400).json({ message: 'Campaign type is required' });
    }

    const response = await aiService.generateCampaignMessage(
      req.user?.businessId,
      campaignType,
      targetService,
      discountPercent ? Number(discountPercent) : undefined,
      notes
    );
    res.json(response);
  } catch (err: any) {
    console.error('Campaign Error:', err);
    res.status(500).json({ message: 'Error generating campaign copy' });
  }
};
