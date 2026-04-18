import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { gymService } from '../services/gymService';
import prisma from '../lib/prisma';

export const gymController = {
  createGym: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { name, address, phone, email, location, feeAmount, feeBillingCycle, feeDueDay, logo, description, equipment } = req.body;
    const existing = await prisma.gym.findUnique({ where: { ownerId: req.user.id } });
    if (existing) { res.status(400).json({ error: 'User already owns a gym' }); return; }
    const gym = await prisma.gym.create({
      data: {
        name, address, phone, email, location, feeAmount, feeBillingCycle, feeDueDay, logo,
        description: description || null,
        equipment: Array.isArray(equipment) ? equipment : [],
        ownerId: req.user.id,
      },
    });
    res.status(201).json(gym);
  }),

  getMyGym: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const gym = await prisma.gym.findUnique({ where: { ownerId: req.user.id } });
    if (!gym) { res.status(404).json({ error: 'No gym found' }); return; }
    res.json(gym);
  }),

  getGym: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { gymId } = req.params;
    const gym = await prisma.gym.findUnique({ where: { id: gymId } });
    if (!gym) { res.status(404).json({ error: 'Gym not found' }); return; }
    res.json(gym);
  }),

  updateGym: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { gymId } = req.params;
    const gym = await prisma.gym.findUnique({ where: { id: gymId } });
    if (!gym || gym.ownerId !== req.user.id) { res.status(403).json({ error: 'Forbidden' }); return; }
    const { name, address, phone, email, feeAmount, feeBillingCycle, feeDueDay, logo, description, equipment, upiId } = req.body;
    const data: any = {};
    if (name) data.name = name;
    if (address !== undefined) data.address = address;
    if (phone !== undefined) data.phone = phone;
    if (email !== undefined) data.email = email;
    if (feeAmount !== undefined) data.feeAmount = feeAmount;
    if (feeBillingCycle) data.feeBillingCycle = feeBillingCycle;
    if (feeDueDay !== undefined) data.feeDueDay = feeDueDay;
    if (logo !== undefined) data.logo = logo;
    if (description !== undefined) data.description = description;
    if (Array.isArray(equipment)) data.equipment = equipment;
    if (upiId !== undefined) data.upiId = upiId || null;
    const updated = await prisma.gym.update({ where: { id: gymId }, data });
    res.json(updated);
  }),

  /* ── Members ─────────────────────────────────────── */
  getMembers: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { gymId } = req.params;
    const members = await gymService.getGymMembers(gymId);
    res.json(members);
  }),

  addMember: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const gymId = req.params.gymId ?? req.body.gymId;
    const { userId } = req.body;
    const gym = await prisma.gym.findUnique({ where: { id: gymId } });
    if (!gym || gym.ownerId !== req.user.id) { res.status(403).json({ error: 'Forbidden' }); return; }
    const existing = await prisma.membership.findUnique({ where: { userId_gymId: { userId, gymId } } });
    if (existing) { res.status(400).json({ error: 'User is already a member' }); return; }
    const membership = await prisma.membership.create({
      data: { userId, gymId, status: 'ACTIVE' },
      include: { user: { select: { id: true, name: true, email: true, phone: true } } },
    });
    await prisma.user.update({ where: { id: userId }, data: { role: 'MEMBER' } });
    res.status(201).json(membership);
  }),

  removeMember: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { memberId } = req.params;
    const membership = await prisma.membership.findUnique({
      where: { id: memberId }, include: { gym: true },
    });
    if (!membership || membership.gym.ownerId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden' }); return;
    }
    await prisma.membership.delete({ where: { id: memberId } });
    // Downgrade role back to INDEPENDENT
    await prisma.user.update({ where: { id: membership.userId }, data: { role: 'INDEPENDENT' } });
    res.json({ message: 'Member removed' });
  }),

  /* ── Trainers ────────────────────────────────────── */
  getTrainers: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { gymId } = req.params;
    const trainers = await prisma.user.findMany({
      where: { gymId, role: 'TRAINER' },
      select: { id: true, name: true, email: true, phone: true, profileImage: true, createdAt: true },
    });
    res.json(trainers);
  }),

  addTrainer: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const gymId = req.params.gymId;
    const { userId } = req.body;
    const gym = await prisma.gym.findUnique({ where: { id: gymId } });
    if (!gym || gym.ownerId !== req.user.id) { res.status(403).json({ error: 'Forbidden' }); return; }
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) { res.status(404).json({ error: 'User not found' }); return; }
    if (user.gymId === gymId && user.role === 'TRAINER') {
      res.status(400).json({ error: 'User is already a trainer at this gym' }); return;
    }
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { role: 'TRAINER', gymId },
      select: { id: true, name: true, email: true, phone: true, profileImage: true, createdAt: true },
    });
    res.status(201).json(updated);
  }),

  removeTrainer: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { gymId, trainerId } = req.params;
    const gym = await prisma.gym.findUnique({ where: { id: gymId } });
    if (!gym || gym.ownerId !== req.user.id) { res.status(403).json({ error: 'Forbidden' }); return; }
    await prisma.user.update({
      where: { id: trainerId },
      data: { role: 'INDEPENDENT', gymId: null },
    });
    res.json({ message: 'Trainer removed' });
  }),

  assignTrainer: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const gymId = req.params.gymId ?? req.body.gymId;
    const { trainerId, memberId } = req.body;
    const gym = await prisma.gym.findUnique({ where: { id: gymId } });
    if (!gym || gym.ownerId !== req.user.id) { res.status(403).json({ error: 'Forbidden' }); return; }
    const assignment = await gymService.assignTrainerToMember(trainerId, memberId, gymId);
    res.status(201).json(assignment);
  }),

  /* ── Payments ────────────────────────────────────── */
  recordPayment: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const gymId = req.params.gymId ?? req.body.gymId;
    const { memberId, amount, paymentMethod, notes, paidUntil } = req.body;
    const gym = await prisma.gym.findUnique({ where: { id: gymId } });
    if (!gym || gym.ownerId !== req.user.id) { res.status(403).json({ error: 'Forbidden' }); return; }
    const payment = await gymService.recordFeePayment(
      memberId, gymId, amount, paymentMethod, notes,
      paidUntil ? new Date(paidUntil) : undefined,
    );
    res.status(201).json(payment);
  }),

  getMemberPayments: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { memberId } = req.params;
    const payments = await prisma.memberPayment.findMany({
      where: { memberId },
      orderBy: { createdAt: 'desc' },
    });
    res.json(payments);
  }),

  getAllPayments: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const gym = await prisma.gym.findUnique({ where: { ownerId: req.user.id } });
    if (!gym) { res.status(404).json({ error: 'No gym found' }); return; }
    const payments = await prisma.memberPayment.findMany({
      where: { gymId: gym.id },
      include: { member: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(payments);
  }),

  getCurrentMembership: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const membership = await prisma.membership.findFirst({
      where: { userId: req.user.id, status: 'ACTIVE' },
      include: { gym: { select: { id: true, name: true, feeAmount: true, feeCurrency: true } } },
      orderBy: { createdAt: 'desc' },
    });
    if (!membership) { res.json(null); return; }
    res.json({
      id: membership.id,
      gymId: membership.gymId,
      gymName: membership.gym?.name,
      status: membership.status,
      feePaidUntil: membership.feePaidUntil,
      feeAmount: membership.gym?.feeAmount,
      feeCurrency: membership.gym?.feeCurrency ?? 'USD',
    });
  }),

  searchUsers: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { q } = req.query;
    if (!q || String(q).length < 2) { res.json([]); return; }
    const users = await prisma.user.findMany({
      where: {
        OR: [
          { email: { contains: String(q), mode: 'insensitive' } },
          { name: { contains: String(q), mode: 'insensitive' } },
        ],
      },
      select: { id: true, name: true, email: true, role: true },
      take: 10,
    });
    res.json(users);
  }),
};
