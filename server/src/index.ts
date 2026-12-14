import { env } from './config/env';
import { connectDatabase } from './config/db';
import { seedDatabase } from './seed';
import { createApp } from './app';

const app = createApp();

async function bootstrap(): Promise<void> {
  try {
    await connectDatabase();
    await seedDatabase();
    app.listen(env.PORT, () => {
      console.log(`[server] Running on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('[server] Failed to start:', err);
    process.exit(1);
  }
}

bootstrap();
