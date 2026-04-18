import prisma from '../lib/prisma';

export const nutritionService = {
  calculateBMI(weight: number, heightCm: number): number {
    const heightM = heightCm / 100;
    return Math.round((weight / (heightM * heightM)) * 10) / 10;
  },

  calculateDailyCalories(
    weight: number,
    heightCm: number,
    age: number,
    gender: 'male' | 'female',
    activityLevel: 'sedentary' | 'light' | 'moderate' | 'very' | 'extreme',
  ): number {
    let bmr = 0;

    if (gender === 'male') {
      bmr = 10 * weight + 6.25 * heightCm - 5 * age + 5;
    } else {
      bmr = 10 * weight + 6.25 * heightCm - 5 * age - 161;
    }

    const activityFactors = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      very: 1.725,
      extreme: 1.9,
    };

    return Math.round(bmr * activityFactors[activityLevel]);
  },

  async getDailyNutritionSummary(userId: string, date: Date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const entries = await prisma.dietEntry.findMany({
      where: {
        userId,
        date: { gte: startOfDay, lte: endOfDay },
      },
    });

    const summary = {
      totalCalories: 0,
      totalProtein: 0,
      totalCarbs: 0,
      totalFats: 0,
      mealCount: entries.length,
      entries,
    };

    entries.forEach((entry) => {
      summary.totalCalories += entry.calories;
      summary.totalProtein += entry.protein;
      summary.totalCarbs += entry.carbs;
      summary.totalFats += entry.fat;
    });

    return summary;
  },

  async getWeeklyNutritionTrend(userId: string, endDate: Date) {
    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - 7);

    const entries = await prisma.dietEntry.findMany({
      where: {
        userId,
        date: { gte: startDate, lte: endDate },
      },
      orderBy: { date: 'asc' },
    });

    const dailyStats = new Map<string, any>();

    entries.forEach((entry) => {
      const dateKey = entry.date.toISOString().split('T')[0];

      if (!dailyStats.has(dateKey)) {
        dailyStats.set(dateKey, {
          date: dateKey,
          calories: 0,
          protein: 0,
          carbs: 0,
          fats: 0,
        });
      }

      const stat = dailyStats.get(dateKey);
      stat.calories += entry.calories;
      stat.protein += entry.protein;
      stat.carbs += entry.carbs;
      stat.fats += entry.fat;
    });

    return Array.from(dailyStats.values());
  },
};
