import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import prisma from '../lib/prisma';

export const paymentRequestController = {
  /* Owner sends a payment request to a member */
  createRequest: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { memberId, amount, dueDate, notes, currency } = req.body;
    if (!memberId || !amount) {
      res.status(400).json({ error: 'memberId and amount are required' }); return;
    }
    const gym = await prisma.gym.findUnique({ where: { ownerId: req.user.id } });
    if (!gym) { res.status(404).json({ error: 'No gym found' }); return; }

    const request = await prisma.paymentRequest.create({
      data: {
        amount: Number(amount),
        currency: currency ?? 'USD',
        dueDate: dueDate ? new Date(dueDate) : null,
        notes: notes ?? null,
        gymId: gym.id,
        memberId,
      },
      include: { member: { select: { id: true, name: true, email: true } } },
    });
    res.status(201).json(request);
  }),

  /* Owner gets all payment requests for their gym */
  getGymRequests: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const gym = await prisma.gym.findUnique({ where: { ownerId: req.user.id } });
    if (!gym) { res.status(404).json({ error: 'No gym found' }); return; }
    const requests = await prisma.paymentRequest.findMany({
      where: { gymId: gym.id },
      include: { member: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(requests);
  }),

  /* Member gets their own payment requests */
  getMyRequests: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const requests = await prisma.paymentRequest.findMany({
      where: { memberId: req.user.id },
      include: { gym: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(requests);
  }),

  /* Owner cancels a request */
  cancelRequest: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { requestId } = req.params;
    const request = await prisma.paymentRequest.findUnique({
      where: { id: requestId }, include: { gym: true },
    });
    if (!request || request.gym.ownerId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden' }); return;
    }
    const updated = await prisma.paymentRequest.update({
      where: { id: requestId }, data: { status: 'cancelled' },
    });
    res.json(updated);
  }),

  /* Owner marks a request as paid */
  markPaid: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { requestId } = req.params;
    const request = await prisma.paymentRequest.findUnique({
      where: { id: requestId }, include: { gym: true },
    });
    if (!request || request.gym.ownerId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden' }); return;
    }
    const updated = await prisma.paymentRequest.update({
      where: { id: requestId }, data: { status: 'paid' },
    });
    res.json(updated);
  }),
};
