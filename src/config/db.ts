import mongoose from 'mongoose';
import { env } from './env';

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  bootSeedPromise: Promise<void> | null;
}

declare global {
  var __mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.__mongooseCache ?? {
  conn: null,
  promise: null,
  bootSeedPromise: null,
};

if (!global.__mongooseCache) {
  global.__mongooseCache = cached;
}

export async function connectDatabase(): Promise<typeof mongoose> {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    mongoose.set('strictQuery', true);
    cached.promise = mongoose
      .connect(env.MONGO_URI)
      .then((mongooseInstance) => {
        console.log(`[db] Connected to MongoDB`);
        return mongooseInstance;
      })
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

/**
 * Ensures MongoDB is connected and initial seed has run once per server lifecycle
 * (matching the Express bootstrap behavior).
 */
export async function ensureDatabaseReady(): Promise<void> {
  if (process.env.SKIP_DB_CONNECT === 'true') {
    return;
  }

  await connectDatabase();

  if (process.env.SKIP_BOOT_SEED === 'true') {
    return;
  }

  if (!cached.bootSeedPromise) {
    cached.bootSeedPromise = (async () => {
      const [{ seedDatabase }, { DEFAULT_PRICING_CONFIG, getOrCreatePricingConfig }, { getExchangeRates }] =
        await Promise.all([
          import('../seed'),
          import('../services/pricingEngine.service'),
          import('../services/exchangeRate.service'),
        ]);

      await seedDatabase();

      // Non-blocking warm-up of backend exchange-rate cache so first client estimate is instant
      void getOrCreatePricingConfig()
        .then((pricing) =>
          getExchangeRates(
            pricing?.cacheDurationHours || DEFAULT_PRICING_CONFIG.cacheDurationHours
          )
        )
        .catch(() => undefined);
    })().catch((err) => {
      cached.bootSeedPromise = null;
      throw err;
    });
  }

  await cached.bootSeedPromise;
}
