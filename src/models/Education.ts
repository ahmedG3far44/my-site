import mongoose, { Document, Schema } from 'mongoose';

export interface IEducation extends Document {
  degree: string;
  institution: string;
  location: string;
  startDate: string;
  endDate: string;
  description: string;
  highlights: string[];
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const EducationSchema = new Schema<IEducation>(
  {
    degree: { type: String, required: true, trim: true },
    institution: { type: String, required: true, trim: true },
    location: { type: String, default: '', trim: true },
    startDate: { type: String, required: true, trim: true },
    endDate: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    highlights: { type: [String], default: [] },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

EducationSchema.index({ order: 1, createdAt: -1 });

export const Education = (mongoose.models.Education as mongoose.Model<IEducation>) || mongoose.model<IEducation>('Education', EducationSchema);
