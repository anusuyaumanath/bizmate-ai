import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  phone?: string;
  role: string;
  businessId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String },
    role: { type: String, enum: ['owner', 'staff'], default: 'owner' },
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
  },
  { timestamps: true }
);

export default mongoose.model<IUser>('User', userSchema);
