import mongoose, { Document, Schema } from 'mongoose';

export interface ISeedState extends Document {
  key: string;
  seededAt: Date;
  version: number;
}

const SeedStateSchema = new Schema<ISeedState>(
  {
    key: { type: String, required: true, unique: true, index: true },
    seededAt: { type: Date, required: true, default: Date.now },
    version: { type: Number, required: true, default: 1 },
  },
  { timestamps: true }
);

export const SeedState = (mongoose.models.SeedState as mongoose.Model<ISeedState>) || mongoose.model<ISeedState>('SeedState', SeedStateSchema);
