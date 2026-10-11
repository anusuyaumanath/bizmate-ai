import { fetchApi } from './apiClient';

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  isMock?: boolean;
}

export interface AIResponse {
  text: string;
  isMock?: boolean;
}

export interface RetentionCustomer {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  totalVisits: number;
  totalSpent: number;
  favoriteService: string;
  lastVisitDate: string | null;
  daysSinceLastVisit: number;
}

export interface RetentionData {
  customers: RetentionCustomer[];
  count30: number;
  count60: number;
  count90: number;
  totalInactive: number;
}

export interface BusinessInsightItem {
  title: string;
  description: string;
  type: 'positive' | 'warning' | 'tip';
}

export interface BusinessInsightsData {
  businessName: string;
  insights: BusinessInsightItem[];
  stats: {
    totalCustomers: number;
    activeServices: number;
    activeStaff: number;
    mostBookedService: string;
    inactiveCustomers: number;
  };
}

export const aiApi = {
  chat: (prompt: string, history: Array<{ role: string; content: string }> = []): Promise<AIResponse> => {
    return fetchApi('/v1/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ prompt, history }),
    });
  },

  generateReply: (params: { message: string; tone: 'Friendly' | 'Professional' | 'Short' | 'Warm'; context?: string }): Promise<AIResponse> => {
    return fetchApi('/v1/ai/reply', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  generateReminder: (params: {
    customerName: string;
    serviceName: string;
    date: string;
    time: string;
    staffName?: string;
  }): Promise<AIResponse> => {
    return fetchApi('/v1/ai/reminder', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  generateReviewResponse: (params: { reviewText: string; rating: number }): Promise<AIResponse> => {
    return fetchApi('/v1/ai/review-response', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  getRetentionCustomers: (minDays: number = 30): Promise<RetentionData> => {
    return fetchApi(`/v1/ai/retention?minDays=${minDays}`);
  },

  generateReengageMessage: (params: {
    name: string;
    daysSinceLastVisit: number;
    favoriteService?: string;
  }): Promise<AIResponse> => {
    return fetchApi('/v1/ai/re-engage', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  getBusinessInsights: (): Promise<BusinessInsightsData> => {
    return fetchApi('/v1/ai/insights');
  },

  generateCampaign: (params: {
    campaignType: string;
    targetService?: string;
    discountPercent?: number;
    notes?: string;
  }): Promise<AIResponse> => {
    return fetchApi('/v1/ai/campaign', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },
};
