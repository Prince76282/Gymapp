// Seed database with sample data - PostgreSQL/Prisma version
import '../src/config/env';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('🌱 Seeding database...');

    // Clear existing data (be careful in production!)
    await prisma.trainerFeedback.deleteMany();
    await prisma.aiSuggestion.deleteMany();
    await prisma.dietEntry.deleteMany();
    await prisma.progressEntry.deleteMany();
    await prisma.workoutEntry.deleteMany();
    await prisma.memberPayment.deleteMany();
    await prisma.trainerAssignment.deleteMany();
    await prisma.membership.deleteMany();
    await prisma.gym.deleteMany();
    await prisma.user.deleteMany();

    const passwordHash = await bcrypt.hash('Password123', 10);

    const owner = await prisma.user.create({
      data: {
        email: 'owner@FitVerse.com',
        passwordHash,
        name: 'John Owner',
        role: 'OWNER',
      },
    });

    const trainer = await prisma.user.create({
      data: {
        email: 'trainer@FitVerse.com',
        passwordHash,
        name: 'Jane Trainer',
        role: 'TRAINER',
      },
    });

    const member = await prisma.user.create({
      data: {
        email: 'member@FitVerse.com',
        passwordHash,
        name: 'Bob Member',
        role: 'MEMBER',
        goalCalories: 2000,
        goalProtein: 150,
        goalCarbs: 250,
        goalFats: 65,
      },
    });

    await prisma.user.create({
      data: {
        email: 'independent@FitVerse.com',
        passwordHash,
        name: 'Alice Independent',
        role: 'INDEPENDENT',
        goalCalories: 2200,
        goalProtein: 165,
        goalCarbs: 275,
        goalFats: 73,
      },
    });

    const gym = await prisma.gym.create({
      data: {
        name: 'FitVerse Main Gym',
        address: '123 Fitness St, Gym City',
        phone: '+1-800-FIT-GYMS',
        email: 'info@FitVerse-main.com',
        feeAmount: 50,
        feeBillingCycle: 'monthly',
        feeDueDay: 1,
        ownerId: owner.id,
      },
    });

    await prisma.membership.create({
      data: {
        userId: member.id,
        gymId: gym.id,
        status: 'ACTIVE',
        membershipType: 'premium',
        feePaidUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    await prisma.trainerAssignment.create({
      data: {
        trainerId: trainer.id,
        memberId: member.id,
        gymId: gym.id,
      },
    });

    await prisma.dietEntry.create({
      data: {
        userId: member.id,
        date: new Date(),
        mealType: 'breakfast',
        foodName: 'Oatmeal with berries',
        quantity: '200g',
        calories: 350,
        protein: 12,
        carbs: 65,
        fat: 5,
        sharedWithTrainer: true,
      },
    });

    await prisma.progressEntry.create({
      data: {
        userId: member.id,
        date: new Date(),
        weight: 85.5,
        bodyFatPercentage: 20,
        notes: 'Starting point',
        photos: [],
      },
    });

    console.log('✅ Database seeding complete!');
    console.log('\n📋 Test Accounts:');
    console.log(`Owner:       owner@FitVerse.com / Password123`);
    console.log(`Trainer:     trainer@FitVerse.com / Password123`);
    console.log(`Member:      member@FitVerse.com / Password123`);
    console.log(`Independent: independent@FitVerse.com / Password123`);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
