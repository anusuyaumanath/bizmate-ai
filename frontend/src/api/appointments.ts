import { fetchApi } from './apiClient';

export type AppointmentStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled' | 'No-show';

export interface AppointmentCustomer {
  _id: string;
  name: string;
  phone: string;
  email?: string;
}

export interface AppointmentService {
  _id: string;
  name: string;
  price: number;
  duration: number;
  category?: string;
}

export interface AppointmentStaff {
  _id: string;
  name: string;
  role: string;
  specialization?: string;
  isActive?: boolean;
}

export interface Appointment {
  _id: string;
  businessId: string;
  customerId: AppointmentCustomer | string;
  serviceId: AppointmentService | string;
  staffId: AppointmentStaff | string;
  date: string;
  startTime: string; // "HH:mm"
  duration: number; // minutes
  price: number;
  status: AppointmentStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentFilters {
  date?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  staffId?: string;
  serviceId?: string;
}

export interface AvailabilityResult {
  available: boolean;
  reason?: string;
  message?: string;
}

export const appointmentApi = {
  getAppointments: (filters: AppointmentFilters = {}): Promise<Appointment[]> => {
    const params = new URLSearchParams();
    if (filters.date) params.append('date', filters.date);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.status && filters.status !== 'all') params.append('status', filters.status);
    if (filters.staffId && filters.staffId !== 'all') params.append('staffId', filters.staffId);
    if (filters.serviceId && filters.serviceId !== 'all') params.append('serviceId', filters.serviceId);

    const queryString = params.toString();
    return fetchApi(`/v1/appointments${queryString ? `?${queryString}` : ''}`);
  },

  getAppointmentById: (id: string): Promise<Appointment> => {
    return fetchApi(`/v1/appointments/${id}`);
  },

  createAppointment: (data: {
    customerId: string;
    serviceId: string;
    staffId: string;
    date: string;
    startTime: string;
    duration?: number;
    price?: number;
    status?: AppointmentStatus;
    notes?: string;
  }): Promise<Appointment> => {
    return fetchApi('/v1/appointments', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateAppointment: (id: string, data: Partial<{
    customerId: string;
    serviceId: string;
    staffId: string;
    date: string;
    startTime: string;
    duration: number;
    price: number;
    status: AppointmentStatus;
    notes: string;
  }>): Promise<Appointment> => {
    return fetchApi(`/v1/appointments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteAppointment: (id: string): Promise<{ message: string; id: string }> => {
    return fetchApi(`/v1/appointments/${id}`, {
      method: 'DELETE',
    });
  },

  checkAvailability: (params: {
    staffId: string;
    date: string;
    startTime: string;
    duration: number;
    excludeId?: string;
  }): Promise<AvailabilityResult> => {
    const query = new URLSearchParams({
      staffId: params.staffId,
      date: params.date,
      startTime: params.startTime,
      duration: params.duration.toString(),
      ...(params.excludeId ? { excludeId: params.excludeId } : {})
    });
    return fetchApi(`/v1/appointments/availability?${query.toString()}`);
  },
};
