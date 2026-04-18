import { disconnectDB } from '../config/database';
import { disconnectRedis } from '../config/redis';

export async function gracefulShutdown(signal: string) {
  console.log(`\n${signal} received. Starting graceful shutdown...`);

  try {
    // Close MongoDB connection
    await disconnectDB();
    console.log('✅ MongoDB disconnected');

    // Close Redis connection
    await disconnectRedis();
    console.log('✅ Redis disconnected');

    console.log('✅ Graceful shutdown complete');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during graceful shutdown:', error);
    process.exit(1);
  }
}

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
