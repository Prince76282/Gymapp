import './env';
import { prisma } from '../lib/prisma';

export const connectDB = async () => {
  try {
    await prisma.$connect();
    console.log('✅ Connected to PostgreSQL successfully');
  } catch (error) {
    console.error('❌ Failed to connect to PostgreSQL:', error);
    throw error;
  }
};

export const disconnectDB = async () => {
  await prisma.$disconnect();
  console.log('Disconnected from PostgreSQL');
};

export default prisma;
