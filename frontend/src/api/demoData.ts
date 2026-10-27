import { fetchApi } from './apiClient';

export interface DemoDataCounts {
  services: number;
  staff: number;
  customers: number;
  appointments: number;
  campaigns?: number;
}

export interface DemoDataStatusResponse {
  success: boolean;
  hasDemoData: boolean;
  counts: DemoDataCounts;
}

export interface SeedDemoDataResponse {
  success: boolean;
  message: string;
  servicesCreated: number;
  staffCreated: number;
  customersCreated: number;
  appointmentsCreated: number;
  campaignsCreated: number;
}

export interface ClearDemoDataResponse {
  success: boolean;
  message: string;
  appointmentsDeleted: number;
  campaignsDeleted: number;
  customersDeleted: number;
  staffDeleted: number;
  servicesDeleted: number;
}

export const demoDataApi = {
  getStatus: async (): Promise<DemoDataStatusResponse> => {
    return fetchApi('/v1/demo-data/status');
  },
  seedDemoData: async (): Promise<SeedDemoDataResponse> => {
    return fetchApi('/v1/demo-data/seed', {
      method: 'POST',
    });
  },
  clearDemoData: async (): Promise<ClearDemoDataResponse> => {
    return fetchApi('/v1/demo-data/clear', {
      method: 'POST',
    });
  },
};
