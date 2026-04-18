import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { gymService } from '../services/gymService';
import prisma from '../lib/prisma';

export const trainerController = {
  getAssignedMembers: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const members = await gymService.getMembersForTrainer(req.user.id);
    res.json(members);
  }),

  provideFeedback: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { dietEntryId, message, rating } = req.body;

    if (!dietEntryId || !message) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    const feedback = await prisma.trainerFeedback.create({
      data: {
        dietEntryId,
        trainerId: req.user.id,
        message,
        rating,
      },
      include: {
        dietEntry: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    res.status(201).json(feedback);
  }),

  getMemberDiet: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { memberId } = req.params;
    const { startDate, endDate } = req.query;

    const assignment = await prisma.trainerAssignment.findUnique({
      where: { trainerId_memberId: { trainerId: req.user.id, memberId } },
    });

    if (!assignment) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const where: any = {
      userId: memberId,
      sharedWithTrainer: true,
    };

    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string),
      };
    }

    const meals = await prisma.dietEntry.findMany({
      where,
      include: {
        trainerFeedbacks: {
          where: { trainerId: req.user.id },
        },
      },
      orderBy: { date: 'desc' },
    });

    res.json(meals);
  }),

  getMemberProgress: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { memberId } = req.params;
    const { startDate, endDate } = req.query;

    const assignment = await prisma.trainerAssignment.findUnique({
      where: { trainerId_memberId: { trainerId: req.user.id, memberId } },
    });

    if (!assignment) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const where: any = { userId: memberId };

    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string),
      };
    }

    const entries = await prisma.progressEntry.findMany({
      where,
      orderBy: { date: 'asc' },
    });

    res.json(entries);
  }),
};
