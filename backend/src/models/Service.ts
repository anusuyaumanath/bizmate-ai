import mongoose, { Document, Schema } from 'mongoose';

export interface IService extends Document {
  businessId: mongoose.Types.ObjectId;
  name: string;
  category?: string;
  price: number;
  duration: number; // in minutes
  description?: string;
  isActive: boolean;
  isDemoData?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const serviceSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    name: { type: String, required: true },
    category: { type: String },
    price: { type: Number, required: true },
    duration: { type: Number, required: true },
    description: { type: String },
    isActive: { type: Boolean, default: true },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model<IService>('Service', serviceSchema);
