import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import prisma from '../lib/prisma';

export const mealPlanController = {
  /* Owner or trainer creates a meal plan for a member */
  createMealPlan: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { memberId, title, description, targetDate, meals, gymId } = req.body;
    if (!memberId || !title || !meals) {
      res.status(400).json({ error: 'memberId, title, and meals are required' }); return;
    }
    const plan = await prisma.mealPlan.create({
      data: {
        title,
        description: description ?? null,
        targetDate: targetDate ? new Date(targetDate) : null,
        meals,
        createdById: req.user.id,
        memberId,
        gymId: gymId ?? null,
      },
      include: {
        createdBy: { select: { id: true, name: true, role: true } },
        member: { select: { id: true, name: true, email: true } },
      },
    });
    res.status(201).json(plan);
  }),

  /* Get all meal plans for a specific member */
  getMemberMealPlans: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { memberId } = req.params;
    const plans = await prisma.mealPlan.findMany({
      where: { memberId },
      include: {
        createdBy: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(plans);
  }),

  /* Get my own meal plans (for members) */
  getMyMealPlans: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const plans = await prisma.mealPlan.findMany({
      where: { memberId: req.user.id },
      include: {
        createdBy: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(plans);
  }),

  deleteMealPlan: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { planId } = req.params;
    const plan = await prisma.mealPlan.findUnique({ where: { id: planId } });
    if (!plan) { res.status(404).json({ error: 'Plan not found' }); return; }
    if (plan.createdById !== req.user.id) {
      res.status(403).json({ error: 'Forbidden' }); return;
    }
    await prisma.mealPlan.delete({ where: { id: planId } });
    res.json({ message: 'Deleted' });
  }),
};
