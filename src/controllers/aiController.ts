import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { aiService } from '../services/aiService';
import prisma from '../lib/prisma';

export const aiController = {
  getFoodSuggestions: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { currentCalories, dailyGoal, mealType, preferences } = req.body;
    if (currentCalories === undefined || !dailyGoal || !mealType) {
      res.status(400).json({ error: 'Missing required fields' }); return;
    }
    // Pull user fitness goal & recent workouts for context
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { fitnessGoal: true, goalCalories: true, goalProtein: true },
    });
    const recentWorkouts = await prisma.workoutEntry.findMany({
      where: { userId: req.user.id },
      orderBy: { date: 'desc' },
      take: 5,
      select: { exerciseName: true, sets: true, reps: true, weight: true, date: true },
    });
    const suggestions = await aiService.getFoodSuggestions(
      currentCalories, dailyGoal, mealType, preferences,
      user?.fitnessGoal ?? undefined, recentWorkouts,
    );
    res.json(suggestions);
  }),

  analyzeFoodImage: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { imageBase64 } = req.body;
    if (!imageBase64) { res.status(400).json({ error: 'Image is required' }); return; }
    const result = await aiService.analyzeFoodImage(imageBase64);
    res.json(result);
  }),

  getWorkoutSuggestions: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { experience, goals, equipment } = req.body;
    if (!experience || !goals || goals.length === 0) {
      res.status(400).json({ error: 'Missing required fields' }); return;
    }
    // Pull gym equipment if member
    let gymEquipment: string[] = equipment ?? [];
    if (gymEquipment.length === 0 && req.user) {
      const membership = await prisma.membership.findFirst({
        where: { userId: req.user.id, status: 'ACTIVE' },
        include: { gym: { select: { equipment: true } } },
      });
      if (membership?.gym?.equipment) gymEquipment = membership.gym.equipment;
    }
    const suggestions = await aiService.getWorkoutSuggestions(experience, goals, gymEquipment);
    res.json(suggestions);
  }),

  /* Owner/trainer gets AI-generated meal plan for a member */
  generateMealPlanForMember: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { memberId } = req.body;
    if (!memberId) { res.status(400).json({ error: 'memberId is required' }); return; }
    const member = await prisma.user.findUnique({
      where: { id: memberId },
      select: {
        name: true, fitnessGoal: true, goalCalories: true, goalProtein: true,
        goalCarbs: true, goalFats: true, weight: true, targetWeight: true,
      },
    });
    if (!member) { res.status(404).json({ error: 'Member not found' }); return; }
    const recentWorkouts = await prisma.workoutEntry.findMany({
      where: { userId: memberId },
      orderBy: { date: 'desc' },
      take: 7,
      select: { exerciseName: true, sets: true, reps: true, date: true },
    });
    const plan = await aiService.generateMealPlanForMember(member, recentWorkouts);
    res.json(plan);
  }),
};
