import { Router } from "express";
import { authMiddleware } from "../middleware/auth";
import { aiController } from "../controllers/aiController";

const router = Router();

// All AI routes require authentication
router.use(authMiddleware);

router.post("/suggestions", aiController.getFoodSuggestions);
router.post("/analyze-food", aiController.analyzeFoodImage);
router.post("/workout-suggestions", aiController.getWorkoutSuggestions);
router.post("/meal-plan-for-member", aiController.generateMealPlanForMember);

export default router;
