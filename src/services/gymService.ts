import prisma from '../lib/prisma';
import { emailService } from './emailService';

export const gymService = {
  async processMonthlyFeeReminders(): Promise<void> {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const gyms = await prisma.gym.findMany({
      where: {
        feeDueDay: { in: [today.getDate(), tomorrow.getDate()] },
      },
    });

    for (const gym of gyms) {
      const memberships = await prisma.membership.findMany({
        where: { gymId: gym.id },
        include: { user: { select: { email: true, name: true } } },
      });

      for (const membership of memberships) {
        if (membership.status === 'ACTIVE') {
          if (!membership.feePaidUntil || new Date(membership.feePaidUntil) < today) {
            await emailService.sendFeeReminderEmail(
              membership.user.email,
              gym.name,
              new Date(today.getFullYear(), today.getMonth(), gym.feeDueDay || today.getDate()),
            );
          }
        }
      }
    }
  },

  async assignTrainerToMember(trainerId: string, memberId: string, gymId: string) {
    const existing = await prisma.trainerAssignment.findUnique({
      where: { trainerId_memberId: { trainerId, memberId } },
    });

    if (existing) {
      throw new Error('Trainer is already assigned to this member');
    }

    const assignment = await prisma.trainerAssignment.create({
      data: { trainerId, memberId, gymId },
    });

    const trainer = await prisma.user.findUnique({ where: { id: trainerId } });
    const member = await prisma.user.findUnique({ where: { id: memberId } });
    const gym = await prisma.gym.findUnique({ where: { id: gymId } });

    if (gym && trainer && member) {
      await emailService.sendTrainerAssignmentEmail(trainer.email, member.name, gym.name);
    }

    return assignment;
  },

  async recordFeePayment(
    memberId: string, gymId: string, amount: number,
    paymentMethod: string, notes?: string, paidUntil?: Date,
  ) {
    const now = new Date();
    const feePaidUntil = paidUntil ?? new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const payment = await prisma.memberPayment.create({
      data: {
        memberId,
        gymId,
        amount,
        paymentMethod,
        status: 'completed',
        billingCycle: 'monthly',
        dueDate: feePaidUntil,
        paidDate: now,
        notes: notes || null,
      },
      include: { member: { select: { id: true, name: true, email: true } } },
    });

    await prisma.membership.updateMany({
      where: { userId: memberId, gymId },
      data: { feePaidUntil, status: 'ACTIVE' },
    });

    return payment;
  },

  async getGymMembers(gymId: string) {
    return prisma.membership.findMany({
      where: { gymId },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
    });
  },

  async getGymTrainers(gymId: string) {
    const assignments = await prisma.trainerAssignment.findMany({
      where: { gymId },
      include: {
        trainer: { select: { id: true, name: true, email: true } },
      },
    });

    const uniqueTrainers = new Map();
    assignments.forEach((a) => {
      if (!uniqueTrainers.has(a.trainer.id)) {
        uniqueTrainers.set(a.trainer.id, a.trainer);
      }
    });

    return Array.from(uniqueTrainers.values());
  },

  async getMembersForTrainer(trainerId: string) {
    return prisma.trainerAssignment.findMany({
      where: { trainerId },
      include: {
        member: { select: { id: true, name: true, email: true } },
        gym: { select: { id: true, name: true } },
      },
    });
  },
};
