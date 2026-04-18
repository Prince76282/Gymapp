import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { requireRole } from '../middleware/roleCheck';
import { mealPlanController } from '../controllers/mealPlanController';

const router = Router();

// Owner/Trainer creates meal plan for member
router.post('/', authMiddleware, requireRole(['OWNER', 'TRAINER']), mealPlanController.createMealPlan);

// Get meal plans for a specific member (owner/trainer)
router.get('/member/:memberId', authMiddleware, requireRole(['OWNER', 'TRAINER']), mealPlanController.getMemberMealPlans);

// Member views their own plans
router.get('/mine', authMiddleware, mealPlanController.getMyMealPlans);

// Delete a meal plan
router.delete('/:planId', authMiddleware, requireRole(['OWNER', 'TRAINER']), mealPlanController.deleteMealPlan);

export default router;
