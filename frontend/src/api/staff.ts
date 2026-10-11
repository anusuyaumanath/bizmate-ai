import { fetchApi } from './apiClient';
import type { Appointment } from './appointments';

export interface DaySchedule {
  isWorking: boolean;
  startTime: string; // "09:00"
  endTime: string;   // "18:00"
}

export interface WeeklySchedule {
  monday: DaySchedule;
  tuesday: DaySchedule;
  wednesday: DaySchedule;
  thursday: DaySchedule;
  friday: DaySchedule;
  saturday: DaySchedule;
  sunday: DaySchedule;
}

export interface StaffStats {
  totalAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  revenueGenerated: number;
}

export interface Staff {
  _id: string;
  businessId?: string;
  name: string;
  role: string;
  phone?: string;
  email?: string;
  specialization?: string;
  workingHours?: WeeklySchedule | string | any;
  isActive: boolean;
  stats?: StaffStats;
  createdAt?: string;
  updatedAt?: string;
}

export const DEFAULT_WEEKLY_SCHEDULE: WeeklySchedule = {
  monday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
  tuesday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
  wednesday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
  thursday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
  friday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
  saturday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
  sunday: { isWorking: false, startTime: '09:00', endTime: '18:00' },
};

export const staffApi = {
  getStaff: (params: { activeOnly?: boolean; status?: 'all' | 'active' | 'inactive' } = {}): Promise<Staff[]> => {
    const searchParams = new URLSearchParams();
    if (params.activeOnly) searchParams.append('activeOnly', 'true');
    if (params.status) searchParams.append('status', params.status);
    const query = searchParams.toString();
    return fetchApi(`/v1/staff${query ? `?${query}` : ''}`);
  },

  getStaffById: (id: string): Promise<Staff> => {
    return fetchApi(`/v1/staff/${id}`);
  },

  getStaffAppointments: (id: string): Promise<Appointment[]> => {
    return fetchApi(`/v1/staff/${id}/appointments`);
  },

  createStaff: (data: Partial<Staff>): Promise<Staff> => {
    return fetchApi('/v1/staff', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateStaff: (id: string, data: Partial<Staff>): Promise<Staff> => {
    return fetchApi(`/v1/staff/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteStaff: (id: string): Promise<{ message: string; softDeleted: boolean; staff?: Staff; id?: string }> => {
    return fetchApi(`/v1/staff/${id}`, {
      method: 'DELETE',
    });
  },
};
