import { env } from './config/env';
import { connectDatabase } from './config/db';
import { seedDatabase } from './seed';
import { createApp } from './app';
import {
  DEFAULT_PRICING_CONFIG,
  getOrCreatePricingConfig,
} from './services/pricingEngine.service';
import { getExchangeRates } from './services/exchangeRate.service';

const app = createApp();

async function bootstrap(): Promise<void> {
  try {
    await connectDatabase();

    // In Docker, the entrypoint runs `npm run seed` before starting Node and sets SKIP_BOOT_SEED=true.
    if (process.env.SKIP_BOOT_SEED !== 'true') {
      await seedDatabase();
    }

    // Non-blocking warm-up of backend exchange-rate cache so first client estimate is instant
    void getOrCreatePricingConfig()
      .then((pricing) =>
        getExchangeRates(
          pricing?.cacheDurationHours || DEFAULT_PRICING_CONFIG.cacheDurationHours
        )
      )
      .catch(() => undefined);

    app.listen(env.PORT, () => {
      console.log(`[server] Running on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('[server] Failed to start:', err);
    process.exit(1);
  }
}

bootstrap();
