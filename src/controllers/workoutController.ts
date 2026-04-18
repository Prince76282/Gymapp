import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import prisma from '../lib/prisma';

export const workoutController = {
  addEntry: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }

    const { date, exerciseName, sets, reps, weight, duration, intensity, notes } = req.body;

    if (!date || !exerciseName || sets === undefined || reps === undefined) {
      res.status(400).json({ error: 'Missing required fields: date, exerciseName, sets, reps' });
      return;
    }

    const entry = await prisma.workoutEntry.create({
      data: {
        userId: req.user.id,
        date: new Date(date),
        exerciseName,
        sets: Number(sets),
        reps: Number(reps),
        weight: weight !== undefined ? Number(weight) : undefined,
        duration: duration !== undefined ? Number(duration) : undefined,
        intensity,
        notes,
      },
    });

    res.status(201).json(entry);
  }),

  getEntries: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }

    const { date, startDate, endDate } = req.query;
    const where: any = { userId: req.user.id };

    if (date) {
      const d = new Date(date as string);
      const start = new Date(d); start.setHours(0, 0, 0, 0);
      const end = new Date(d); end.setHours(23, 59, 59, 999);
      where.date = { gte: start, lte: end };
    } else if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string),
      };
    }

    const entries = await prisma.workoutEntry.findMany({
      where,
      orderBy: { date: 'desc' },
    });

    res.json(entries);
  }),

  updateEntry: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }

    const { entryId } = req.params;
    const entry = await prisma.workoutEntry.findUnique({ where: { id: entryId } });

    if (!entry || entry.userId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden' }); return;
    }

    const { exerciseName, sets, reps, weight, duration, intensity, notes } = req.body;
    const data: any = {};
    if (exerciseName) data.exerciseName = exerciseName;
    if (sets !== undefined) data.sets = Number(sets);
    if (reps !== undefined) data.reps = Number(reps);
    if (weight !== undefined) data.weight = Number(weight);
    if (duration !== undefined) data.duration = Number(duration);
    if (intensity) data.intensity = intensity;
    if (notes !== undefined) data.notes = notes;

    const updated = await prisma.workoutEntry.update({ where: { id: entryId }, data });
    res.json(updated);
  }),

  deleteEntry: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }

    const { entryId } = req.params;
    const entry = await prisma.workoutEntry.findUnique({ where: { id: entryId } });

    if (!entry || entry.userId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden' }); return;
    }

    await prisma.workoutEntry.delete({ where: { id: entryId } });
    res.json({ message: 'Workout entry deleted' });
  }),
};
