import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import prisma from '../lib/prisma';

export const trainerPaymentController = {
  /* Owner pays a trainer */
  payTrainer: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { trainerId, amount, paymentMethod, notes, period, currency } = req.body;
    if (!trainerId || !amount || !paymentMethod) {
      res.status(400).json({ error: 'trainerId, amount, and paymentMethod are required' }); return;
    }
    const gym = await prisma.gym.findUnique({ where: { ownerId: req.user.id } });
    if (!gym) { res.status(404).json({ error: 'No gym found' }); return; }

    const payment = await prisma.trainerPayment.create({
      data: {
        amount: Number(amount),
        currency: currency ?? 'USD',
        paymentMethod,
        notes: notes ?? null,
        period: period ?? null,
        status: 'completed',
        gymId: gym.id,
        trainerId,
        paidById: req.user.id,
      },
      include: {
        trainer: { select: { id: true, name: true, email: true } },
        paidBy: { select: { id: true, name: true } },
      },
    });
    res.status(201).json(payment);
  }),

  /* Owner gets all trainer payments for their gym */
  getTrainerPayments: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const gym = await prisma.gym.findUnique({ where: { ownerId: req.user.id } });
    if (!gym) { res.status(404).json({ error: 'No gym found' }); return; }
    const payments = await prisma.trainerPayment.findMany({
      where: { gymId: gym.id },
      include: { trainer: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(payments);
  }),

  /* Trainer gets their own payments */
  getMyPayments: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const payments = await prisma.trainerPayment.findMany({
      where: { trainerId: req.user.id },
      include: { gym: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(payments);
  }),
};
