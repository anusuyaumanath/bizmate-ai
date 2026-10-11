import { fetchApi } from './apiClient';

export type CampaignType =
  | 'reengagement'
  | 'birthday'
  | 'new_customer'
  | 'repeat'
  | 'service_promo'
  | 'referral'
  | 'festival'
  | 'custom';

export type AudienceType =
  | 'all'
  | 'new'
  | 'repeat'
  | 'inactive30'
  | 'inactive60'
  | 'inactive90'
  | 'service';

export type CampaignStatus = 'draft' | 'scheduled' | 'active' | 'completed' | 'cancelled';
export type OfferType = 'none' | 'percentage' | 'fixed' | 'free_addon' | 'custom';

export interface Campaign {
  _id: string;
  businessId: string;
  name: string;
  type: CampaignType;
  audienceType: AudienceType;
  serviceId?: { _id: string; name: string; category?: string; price?: number } | string;
  audienceFilter?: string;
  audienceCount: number;
  offerType: OfferType;
  offerValue?: string;
  goal?: string;
  tone?: string;
  title?: string;
  message: string;
  callToAction?: string;
  status: CampaignStatus;
  scheduledAt?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignStats {
  total: number;
  draft: number;
  scheduled: number;
  active: number;
  completed: number;
  cancelled: number;
}

export interface MarketingOpportunity {
  id: string;
  title: string;
  description: string;
  campaignType: CampaignType;
  audienceType: AudienceType;
  serviceId?: string;
  recommendedAction: string;
}

export interface CampaignInput {
  name: string;
  type: CampaignType;
  audienceType: AudienceType;
  serviceId?: string;
  offerType?: OfferType;
  offerValue?: string;
  goal?: string;
  tone?: string;
  title?: string;
  message: string;
  callToAction?: string;
  status?: CampaignStatus;
  scheduledAt?: string;
}

export const campaignApi = {
  getCampaigns: async (params?: { status?: string; search?: string; sort?: string }): Promise<Campaign[]> => {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.search) query.append('search', params.search);
    if (params?.sort) query.append('sort', params.sort);
    const queryString = query.toString();
    return fetchApi(`/v1/campaigns${queryString ? `?${queryString}` : ''}`);
  },

  getCampaignStats: async (): Promise<CampaignStats> => {
    return fetchApi('/v1/campaigns/stats');
  },

  getAudienceCount: async (audienceType: string, serviceId?: string): Promise<{ count: number }> => {
    const query = new URLSearchParams({ audienceType });
    if (serviceId) query.append('serviceId', serviceId);
    return fetchApi(`/v1/campaigns/audience-count?${query.toString()}`);
  },

  getOpportunities: async (): Promise<{ opportunities: MarketingOpportunity[] }> => {
    return fetchApi('/v1/campaigns/opportunities');
  },

  getCampaign: async (id: string): Promise<Campaign> => {
    return fetchApi(`/v1/campaigns/${id}`);
  },

  createCampaign: async (data: CampaignInput): Promise<{ message: string; campaign: Campaign }> => {
    return fetchApi('/v1/campaigns', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateCampaign: async (id: string, data: Partial<CampaignInput>): Promise<{ message: string; campaign: Campaign }> => {
    return fetchApi(`/v1/campaigns/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteCampaign: async (id: string): Promise<{ message: string }> => {
    return fetchApi(`/v1/campaigns/${id}`, {
      method: 'DELETE',
    });
  },

  cancelCampaign: async (id: string): Promise<{ message: string; campaign: Campaign }> => {
    return fetchApi(`/v1/campaigns/${id}/cancel`, {
      method: 'POST',
    });
  },

  scheduleCampaign: async (id: string, scheduledAt: string): Promise<{ message: string; campaign: Campaign }> => {
    return fetchApi(`/v1/campaigns/${id}/schedule`, {
      method: 'POST',
      body: JSON.stringify({ scheduledAt }),
    });
  },

  generateCampaignContent: async (data: {
    campaignType: string;
    targetService?: string;
    discountPercent?: number;
    notes?: string;
  }): Promise<{ text: string; isMock: boolean }> => {
    return fetchApi('/v1/ai/campaign', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};
