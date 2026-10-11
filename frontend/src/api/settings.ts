import { fetchApi } from './apiClient';

export interface BusinessProfile {
  name: string;
  ownerName: string;
  type: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  website: string;
  description: string;
}

export interface DaySchedule {
  isWorking: boolean;
  startTime: string;
  endTime: string;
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

export interface AppointmentSettings {
  bufferTime: number;
  bookingLeadTime: number;
  cancellationWindow: number;
  autoConfirm: boolean;
}

export interface NotificationSettings {
  emailNotifications: boolean;
  smsNotifications: boolean;
  appointmentReminders: boolean;
  inactiveCustomerAlerts: boolean;
}

export interface AiPreferences {
  tone: 'Professional' | 'Friendly' | 'Premium' | 'Conversational';
  autoSuggestions: boolean;
  autoCampaigns: boolean;
}

export interface SubscriptionInfo {
  plan: string;
  status: string;
  renewalDate?: string | null;
}

export interface AccountInfo {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface SettingsResponse {
  profile: BusinessProfile;
  workingHours: WeeklySchedule;
  appointmentSettings: AppointmentSettings;
  notificationSettings: NotificationSettings;
  aiPreferences: AiPreferences;
  subscription: SubscriptionInfo;
  account: AccountInfo;
}

export const settingsApi = {
  getSettings: async (): Promise<SettingsResponse> => {
    return fetchApi('/v1/settings');
  },

  updateProfile: async (data: Partial<BusinessProfile>): Promise<{ message: string; profile: BusinessProfile }> => {
    return fetchApi('/v1/settings/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  updateWorkingHours: async (weeklySchedule: WeeklySchedule): Promise<{ message: string; workingHours: WeeklySchedule }> => {
    return fetchApi('/v1/settings/working-hours', {
      method: 'PUT',
      body: JSON.stringify({ weeklySchedule }),
    });
  },

  updateAppointmentSettings: async (data: AppointmentSettings): Promise<{ message: string; appointmentSettings: AppointmentSettings }> => {
    return fetchApi('/v1/settings/appointment-rules', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  updateNotificationSettings: async (data: NotificationSettings): Promise<{ message: string; notificationSettings: NotificationSettings }> => {
    return fetchApi('/v1/settings/notifications', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  updateAiPreferences: async (data: AiPreferences): Promise<{ message: string; aiPreferences: AiPreferences }> => {
    return fetchApi('/v1/settings/ai-preferences', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  changePassword: async (data: { currentPassword: string; newPassword: string; confirmPassword: string }): Promise<{ message: string }> => {
    return fetchApi('/v1/settings/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};
