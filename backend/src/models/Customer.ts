import mongoose, { Document, Schema } from 'mongoose';

export interface ICustomer extends Document {
  businessId: mongoose.Types.ObjectId;
  name: string;
  phone: string;
  email?: string;
  dateOfBirth?: Date;
  notes?: string;
  totalVisits: number;
  totalSpending: number;
  lastVisit?: Date;
  lastVisitDate?: Date;
  nextAppointment?: Date;
  isDemoData?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const customerSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String },
    dateOfBirth: { type: Date },
    notes: { type: String },
    totalVisits: { type: Number, default: 0 },
    totalSpending: { type: Number, default: 0 },
    lastVisit: { type: Date },
    lastVisitDate: { type: Date },
    nextAppointment: { type: Date },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model<ICustomer>('Customer', customerSchema);
