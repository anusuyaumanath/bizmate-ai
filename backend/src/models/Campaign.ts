import mongoose, { Document, Schema } from 'mongoose';

export type CampaignType =
  | 'reengagement'
  | 'birthday'
  | 'new_customer'
  | 'repeat'
  | 'service_promo'
  | 'referral'
  | 'festival'
  | 'custom';

export type AudienceType =
  | 'all'
  | 'new'
  | 'repeat'
  | 'inactive30'
  | 'inactive60'
  | 'inactive90'
  | 'service';

export type CampaignStatus = 'draft' | 'scheduled' | 'active' | 'completed' | 'cancelled';

export interface ICampaign extends Document {
  businessId: mongoose.Types.ObjectId;
  name: string;
  type: CampaignType;
  audienceType: AudienceType;
  serviceId?: mongoose.Types.ObjectId;
  audienceFilter?: string;
  audienceCount: number;
  offerType: 'none' | 'percentage' | 'fixed' | 'free_addon' | 'custom';
  offerValue?: string;
  goal?: string;
  tone?: string;
  title?: string;
  message: string;
  callToAction?: string;
  status: CampaignStatus;
  scheduledAt?: Date;
  createdBy?: mongoose.Types.ObjectId;
  isDemoData?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const campaignSchema = new Schema<ICampaign>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: ['reengagement', 'birthday', 'new_customer', 'repeat', 'service_promo', 'referral', 'festival', 'custom'],
    },
    audienceType: {
      type: String,
      required: true,
      enum: ['all', 'new', 'repeat', 'inactive30', 'inactive60', 'inactive90', 'service'],
    },
    serviceId: { type: Schema.Types.ObjectId, ref: 'Service' },
    audienceFilter: { type: String },
    audienceCount: { type: Number, default: 0 },
    offerType: {
      type: String,
      enum: ['none', 'percentage', 'fixed', 'free_addon', 'custom'],
      default: 'none',
    },
    offerValue: { type: String, trim: true },
    goal: { type: String, trim: true },
    tone: { type: String, default: 'Friendly' },
    title: { type: String, trim: true },
    message: { type: String, required: true },
    callToAction: { type: String, trim: true },
    status: {
      type: String,
      enum: ['draft', 'scheduled', 'active', 'completed', 'cancelled'],
      default: 'draft',
      index: true,
    },
    scheduledAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

campaignSchema.index({ businessId: 1, createdAt: -1 });

export default mongoose.model<ICampaign>('Campaign', campaignSchema);
