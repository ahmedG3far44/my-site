import mongoose, { Document, Schema } from 'mongoose';

export interface ISkillItem {
  name: string;
}

export interface ISkillGroup extends Document {
  category: string;
  icon: string;
  skills: ISkillItem[];
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const SkillItemSchema = new Schema<ISkillItem>(
  {
    name: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const SkillGroupSchema = new Schema<ISkillGroup>(
  {
    category: { type: String, required: true, trim: true },
    icon: { type: String, default: 'Code2' },
    skills: { type: [SkillItemSchema], default: [] },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

SkillGroupSchema.index({ order: 1, createdAt: 1 });

export const SkillGroup = (mongoose.models.SkillGroup as mongoose.Model<ISkillGroup>) || mongoose.model<ISkillGroup>('SkillGroup', SkillGroupSchema);
