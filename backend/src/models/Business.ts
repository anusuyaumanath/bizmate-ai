import mongoose, { Document, Schema } from 'mongoose';

export interface IDaySchedule {
  isWorking: boolean;
  startTime: string; // e.g. "09:00"
  endTime: string;   // e.g. "18:00"
}

export interface IWeeklySchedule {
  monday: IDaySchedule;
  tuesday: IDaySchedule;
  wednesday: IDaySchedule;
  thursday: IDaySchedule;
  friday: IDaySchedule;
  saturday: IDaySchedule;
  sunday: IDaySchedule;
}

export interface IAppointmentSettings {
  bufferTime: number; // in minutes (0, 5, 10, 15, 30)
  bookingLeadTime: number; // in hours (e.g. 2, 4, 12, 24)
  cancellationWindow: number; // in hours (e.g. 12, 24, 48)
  autoConfirm: boolean;
}

export interface INotificationSettings {
  emailNotifications: boolean;
  smsNotifications: boolean;
  appointmentReminders: boolean;
  inactiveCustomerAlerts: boolean;
}

export interface IAiPreferences {
  tone: 'Professional' | 'Friendly' | 'Premium' | 'Conversational';
  autoSuggestions: boolean;
  autoCampaigns: boolean;
}

export interface ISubscriptionInfo {
  plan: string;
  status: string;
  renewalDate?: Date | null;
}

export interface IBusiness extends Document {
  name: string;
  type: string;
  ownerName?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  website?: string;
  description?: string;
  workingHours?: string;
  weeklySchedule?: IWeeklySchedule | any;
  appointmentSettings?: IAppointmentSettings;
  notificationSettings?: INotificationSettings;
  aiPreferences?: IAiPreferences;
  subscription?: ISubscriptionInfo;
  createdAt: Date;
  updatedAt: Date;
}

const businessSchema = new Schema(
  {
    name: { type: String, required: true },
    type: { type: String, default: 'Salon' },
    ownerName: { type: String },
    email: { type: String },
    phone: { type: String },
    address: { type: String },
    city: { type: String },
    state: { type: String },
    postalCode: { type: String },
    website: { type: String },
    description: { type: String },
    workingHours: { type: String },
    weeklySchedule: { type: Schema.Types.Mixed },
    appointmentSettings: {
      bufferTime: { type: Number, default: 15 },
      bookingLeadTime: { type: Number, default: 2 },
      cancellationWindow: { type: Number, default: 24 },
      autoConfirm: { type: Boolean, default: true },
    },
    notificationSettings: {
      emailNotifications: { type: Boolean, default: true },
      smsNotifications: { type: Boolean, default: true },
      appointmentReminders: { type: Boolean, default: true },
      inactiveCustomerAlerts: { type: Boolean, default: true },
    },
    aiPreferences: {
      tone: { type: String, default: 'Friendly' },
      autoSuggestions: { type: Boolean, default: true },
      autoCampaigns: { type: Boolean, default: false },
    },
    subscription: {
      plan: { type: String, default: 'Free / Demo' },
      status: { type: String, default: 'Demo Mode' },
      renewalDate: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

export default mongoose.model<IBusiness>('Business', businessSchema);
