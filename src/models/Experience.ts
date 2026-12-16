import mongoose, { Document, Schema } from 'mongoose';

export interface IExperience extends Document {
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
  highlights: string[];
  techStack: string[];
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const ExperienceSchema = new Schema<IExperience>(
  {
    role: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, default: 'Remote', trim: true },
    startDate: { type: String, required: true, trim: true },
    endDate: { type: String, default: '', trim: true },
    current: { type: Boolean, default: false },
    description: { type: String, required: true },
    highlights: { type: [String], default: [] },
    techStack: { type: [String], default: [] },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

ExperienceSchema.index({ order: 1, createdAt: -1 });

export const Experience = (mongoose.models.Experience as mongoose.Model<IExperience>) || mongoose.model<IExperience>('Experience', ExperienceSchema);
