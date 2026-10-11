import mongoose, { Document, Schema } from 'mongoose';

export interface IDaySchedule {
  isWorking: boolean;
  startTime: string; // "09:00"
  endTime: string;   // "18:00"
}

export type IWeeklySchedule = {
  monday?: IDaySchedule;
  tuesday?: IDaySchedule;
  wednesday?: IDaySchedule;
  thursday?: IDaySchedule;
  friday?: IDaySchedule;
  saturday?: IDaySchedule;
  sunday?: IDaySchedule;
};

export interface IStaff extends Document {
  businessId: mongoose.Types.ObjectId;
  name: string;
  role: string;
  phone?: string;
  email?: string;
  specialization?: string;
  workingHours?: IWeeklySchedule | string | any;
  isActive: boolean;
  isDemoData?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const staffSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    name: { type: String, required: true },
    role: { type: String, required: true },
    phone: { type: String },
    email: { type: String },
    specialization: { type: String },
    workingHours: { type: Schema.Types.Mixed },
    isActive: { type: Boolean, default: true },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model<IStaff>('Staff', staffSchema);
