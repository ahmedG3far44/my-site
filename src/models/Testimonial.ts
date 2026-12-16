import mongoose, { Document, Schema } from 'mongoose';

export type TestimonialType = 'recommendation' | 'feedback';

export interface ITestimonial extends Document {
  name: string;
  role: string;
  company: string;
  quote: string;
  type: TestimonialType;
  avatarUrl: string;
  order: number;
  inviteToken?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TestimonialSchema = new Schema<ITestimonial>(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    quote: { type: String, required: true },
    type: {
      type: String,
      enum: ['recommendation', 'feedback'],
      default: 'recommendation',
    },
    avatarUrl: { type: String, default: '' },
    order: { type: Number, default: 0 },
    inviteToken: { type: String, default: '' },
  },
  { timestamps: true }
);

TestimonialSchema.index({ order: 1, createdAt: -1 });

export const Testimonial = (mongoose.models.Testimonial as mongoose.Model<ITestimonial>) || mongoose.model<ITestimonial>('Testimonial', TestimonialSchema);
