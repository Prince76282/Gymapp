import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import prisma from '../lib/prisma';

export const progressController = {
  addEntry: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const {
      date,
      weight,
      bodyFatPercentage,
      chestMeasurement,
      waistMeasurement,
      hipsMeasurement,
      armMeasurement,
      thighMeasurement,
      notes,
      photos,
    } = req.body;

    if (!date || weight === undefined) {
      res.status(400).json({ error: 'Date and weight are required' });
      return;
    }

    const entry = await prisma.progressEntry.create({
      data: {
        userId: req.user.id,
        date: new Date(date),
        weight,
        bodyFatPercentage,
        chestMeasurement,
        waistMeasurement,
        hipsMeasurement,
        armMeasurement,
        thighMeasurement,
        notes,
        photos: photos || [],
      },
    });

    res.status(201).json(entry);
  }),

  getEntries: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { startDate, endDate } = req.query;

    const where: any = { userId: req.user.id };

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

  getStats: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { startDate, endDate } = req.query;

    const where: any = { userId: req.user.id };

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

    if (entries.length === 0) {
      res.json({
        startDate: null,
        endDate: null,
        startWeight: 0,
        currentWeight: 0,
        weightChange: 0,
        weightChangePercentage: 0,
        entries: [],
        averageWeeklyChange: 0,
      });
      return;
    }

    const startW = entries[0].date;
    const endW = entries[entries.length - 1].date;
    const startWeight = entries[0].weight;
    const currentWeight = entries[entries.length - 1].weight;
    const weightChange = currentWeight - startWeight;
    const weightChangePercentage = (weightChange / startWeight) * 100;

    const daysDiff = Math.ceil(
      (new Date(endW).getTime() - new Date(startW).getTime()) / (1000 * 60 * 60 * 24),
    );
    const weeks = Math.max(1, daysDiff / 7);
    const averageWeeklyChange = weightChange / weeks;

    res.json({
      startDate: startW,
      endDate: endW,
      startWeight,
      currentWeight,
      weightChange: Math.round(weightChange * 10) / 10,
      weightChangePercentage: Math.round(weightChangePercentage * 10) / 10,
      entries,
      averageWeeklyChange: Math.round(averageWeeklyChange * 10) / 10,
    });
  }),

  updateEntry: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { entryId } = req.params;
    const { weight, bodyFatPercentage, chestMeasurement, waistMeasurement, notes, photos } =
      req.body;

    const entry = await prisma.progressEntry.findUnique({ where: { id: entryId } });

    if (!entry || entry.userId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const data: any = {};
    if (weight !== undefined) data.weight = weight;
    if (bodyFatPercentage !== undefined) data.bodyFatPercentage = bodyFatPercentage;
    if (chestMeasurement !== undefined) data.chestMeasurement = chestMeasurement;
    if (waistMeasurement !== undefined) data.waistMeasurement = waistMeasurement;
    if (notes) data.notes = notes;
    if (photos) data.photos = photos;

    const updated = await prisma.progressEntry.update({ where: { id: entryId }, data });

    res.json(updated);
  }),

  deleteEntry: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { entryId } = req.params;

    const entry = await prisma.progressEntry.findUnique({ where: { id: entryId } });

    if (!entry || entry.userId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    await prisma.progressEntry.delete({ where: { id: entryId } });

    res.json({ message: 'Entry deleted' });
  }),
};
