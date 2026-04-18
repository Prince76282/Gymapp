import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { nutritionService } from '../services/nutritionService';
import prisma from '../lib/prisma';

export const dietController = {
  addMeal: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { date, mealType, foodName, quantity, calories, protein, carbs, fat, notes, imageUrl } =
      req.body;

    if (!date || !mealType || !foodName || calories === undefined) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    const entry = await prisma.dietEntry.create({
      data: {
        userId: req.user.id,
        date: new Date(date),
        mealType,
        foodName,
        quantity,
        calories,
        protein: protein || 0,
        carbs: carbs || 0,
        fat: fat || 0,
        notes,
        imageUrl,
      },
    });

    res.status(201).json(entry);
  }),

  getMeals: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { date, startDate, endDate } = req.query;

    const where: any = { userId: req.user.id };

    if (date) {
      const startOfDay = new Date(date as string);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date as string);
      endOfDay.setHours(23, 59, 59, 999);
      where.date = { gte: startOfDay, lte: endOfDay };
    } else if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string),
      };
    }

    const meals = await prisma.dietEntry.findMany({
      where,
      orderBy: { date: 'desc' },
    });

    res.json(meals);
  }),

  getDailyNutrition: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { date } = req.query;
    if (!date) {
      res.status(400).json({ error: 'Date is required' });
      return;
    }

    const summary = await nutritionService.getDailyNutritionSummary(
      req.user.id,
      new Date(date as string),
    );

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { goalCalories: true, goalProtein: true, goalCarbs: true, goalFats: true },
    });

    res.json({
      ...summary,
      goals: user || {},
    });
  }),

  updateMeal: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { mealId } = req.params;
    const { foodName, quantity, calories, protein, carbs, fat, notes, imageUrl } = req.body;

    const meal = await prisma.dietEntry.findUnique({ where: { id: mealId } });

    if (!meal || meal.userId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const data: any = {};
    if (foodName) data.foodName = foodName;
    if (quantity) data.quantity = quantity;
    if (calories !== undefined) data.calories = calories;
    if (protein !== undefined) data.protein = protein;
    if (carbs !== undefined) data.carbs = carbs;
    if (fat !== undefined) data.fat = fat;
    if (notes) data.notes = notes;
    if (imageUrl) data.imageUrl = imageUrl;

    const updated = await prisma.dietEntry.update({ where: { id: mealId }, data });

    res.json(updated);
  }),

  deleteMeal: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { mealId } = req.params;

    const meal = await prisma.dietEntry.findUnique({ where: { id: mealId } });

    if (!meal || meal.userId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    await prisma.dietEntry.delete({ where: { id: mealId } });

    res.json({ message: 'Meal deleted' });
  }),

  setDailyGoals: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { calories, protein, carbs, fats } = req.body;

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        goalCalories: calories,
        goalProtein: protein,
        goalCarbs: carbs,
        goalFats: fats,
      },
      select: { goalCalories: true, goalProtein: true, goalCarbs: true, goalFats: true },
    });

    res.json(updated);
  }),

  shareMealWithTrainer: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { mealId, shared } = req.body;

    const meal = await prisma.dietEntry.findUnique({ where: { id: mealId } });

    if (!meal || meal.userId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const updated = await prisma.dietEntry.update({
      where: { id: mealId },
      data: { sharedWithTrainer: shared },
    });

    res.json(updated);
  }),
};
