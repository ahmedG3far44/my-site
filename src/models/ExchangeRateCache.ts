import mongoose, { Document, Schema } from 'mongoose';

export interface IExchangeRateCache extends Document {
  baseCurrency: string;
  rates: Record<string, number>;
  provider: string;
  fetchedAt: Date;
  providerUpdatedAt: string;
  lastAttemptAt: Date;
  lastError: string;
  createdAt: Date;
  updatedAt: Date;
}

const ExchangeRateCacheSchema = new Schema<IExchangeRateCache>(
  {
    baseCurrency: { type: String, required: true, unique: true, uppercase: true, default: 'USD' },
    rates: {
      type: Map,
      of: Number,
      default: {},
    },
    provider: { type: String, required: true, default: 'open.er-api.com' },
    fetchedAt: { type: Date, required: true },
    providerUpdatedAt: { type: String, default: '' },
    lastAttemptAt: { type: Date, default: Date.now },
    lastError: { type: String, default: '' },
  },
  { timestamps: true }
);

export const ExchangeRateCache = (mongoose.models.ExchangeRateCache as mongoose.Model<IExchangeRateCache>) || mongoose.model<IExchangeRateCache>('ExchangeRateCache', ExchangeRateCacheSchema);
