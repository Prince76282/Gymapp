import { Router } from "express";
import { authMiddleware } from "../middleware/auth";
import { dietController } from "../controllers/dietController";

const router = Router();

// All diet routes require authentication
router.use(authMiddleware);

router.post("/meals", dietController.addMeal);
router.get("/meals", dietController.getMeals);
router.get("/nutrition", dietController.getDailyNutrition);
router.put("/meals/:mealId", dietController.updateMeal);
router.delete("/meals/:mealId", dietController.deleteMeal);
router.post("/goals", dietController.setDailyGoals);
router.post("/meals/:mealId/share", dietController.shareMealWithTrainer);

export default router;
