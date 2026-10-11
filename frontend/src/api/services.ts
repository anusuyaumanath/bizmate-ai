import { fetchApi } from './apiClient';

export interface Service {
  _id: string;
  businessId?: string;
  name: string;
  category?: string;
  price: number;
  duration: number;
  description?: string;
  isActive: boolean;
  totalBookings?: number;
  createdAt?: string;
  updatedAt?: string;
}

export const serviceApi = {
  getServices: (params: { activeOnly?: boolean; status?: 'all' | 'active' | 'inactive' } = {}): Promise<Service[]> => {
    const searchParams = new URLSearchParams();
    if (params.activeOnly) searchParams.append('activeOnly', 'true');
    if (params.status) searchParams.append('status', params.status);
    const query = searchParams.toString();
    return fetchApi(`/v1/services${query ? `?${query}` : ''}`);
  },

  getServiceById: (id: string): Promise<Service> => {
    return fetchApi(`/v1/services/${id}`);
  },

  createService: (data: Partial<Service>): Promise<Service> => {
    return fetchApi('/v1/services', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateService: (id: string, data: Partial<Service>): Promise<Service> => {
    return fetchApi(`/v1/services/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteService: (id: string): Promise<{ message: string; softDeleted: boolean; service?: Service; id?: string }> => {
    return fetchApi(`/v1/services/${id}`, {
      method: 'DELETE',
    });
  },
};
