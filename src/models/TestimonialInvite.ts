import mongoose, { Document, Schema } from 'mongoose';

export interface ITestimonialInvite extends Document {
  token: string;
  label: string;
  active: boolean;
  usedCount: number;
  maxUses: number; // 0 = unlimited, 1 = single-use
  createdAt: Date;
  updatedAt: Date;
}

const TestimonialInviteSchema = new Schema<ITestimonialInvite>(
  {
    token: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    label: {
      type: String,
      default: 'Client / Manager Invite',
      trim: true,
    },
    active: {
      type: Boolean,
      default: true,
    },
    usedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxUses: {
      type: Number,
      default: 1,
      min: 0,
    },
  },
  { timestamps: true }
);

export const TestimonialInvite = (mongoose.models.TestimonialInvite as mongoose.Model<ITestimonialInvite>) || mongoose.model<ITestimonialInvite>('TestimonialInvite', TestimonialInviteSchema);
