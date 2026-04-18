import { Router } from "express";
import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/roleCheck";
import { trainerController } from "../controllers/trainerController";

const router = Router();

// All trainer routes require authentication and trainer role
router.use(authMiddleware);
router.use(requireRole(["TRAINER"]));

// Get assigned members
router.get("/members", trainerController.getAssignedMembers);

// Provide feedback on member's diet
router.post("/feedback", trainerController.provideFeedback);

// View member's diet (shared with trainer)
router.get("/members/:memberId/diet", trainerController.getMemberDiet);

// View member's progress
router.get("/members/:memberId/progress", trainerController.getMemberProgress);

export default router;
