import mongoose, { Document, Schema } from 'mongoose';

export interface IAdminThemeColors {
  bgBase: string;
  bgSidebar: string;
  bgCard: string;
  bgInput: string;
  borderColor: string;
  primaryColor: string;
  primaryText: string;
  textPrimary: string;
  textMuted: string;
}

export interface IAdminTheme extends Document {
  name: string;
  isPreset: boolean;
  isActive: boolean;
  colors: IAdminThemeColors;
  createdAt: Date;
  updatedAt: Date;
}

const AdminThemeColorsSchema = new Schema<IAdminThemeColors>(
  {
    bgBase: { type: String, required: true, default: '#020617' },
    bgSidebar: { type: String, required: true, default: '#020617' },
    bgCard: { type: String, required: true, default: '#0f172a' },
    bgInput: { type: String, required: true, default: '#020617' },
    borderColor: { type: String, required: true, default: '#1e293b' },
    primaryColor: { type: String, required: true, default: '#38bdf8' },
    primaryText: { type: String, required: true, default: '#020617' },
    textPrimary: { type: String, required: true, default: '#f1f5f9' },
    textMuted: { type: String, required: true, default: '#94a3b8' },
  },
  { _id: false }
);

const AdminThemeSchema = new Schema<IAdminTheme>(
  {
    name: { type: String, required: true, trim: true, unique: true },
    isPreset: { type: Boolean, default: false },
    isActive: { type: Boolean, default: false },
    colors: { type: AdminThemeColorsSchema, required: true },
  },
  { timestamps: true }
);

AdminThemeSchema.index({ isPreset: -1, createdAt: 1 });

export const AdminTheme = (mongoose.models.AdminTheme as mongoose.Model<IAdminTheme>) || mongoose.model<IAdminTheme>('AdminTheme', AdminThemeSchema);
