import { Router } from "express";
import { authMiddleware } from "../middleware/auth";
import { progressController } from "../controllers/progressController";

const router = Router();

// All progress routes require authentication
router.use(authMiddleware);

router.post("/entries", progressController.addEntry);
router.get("/entries", progressController.getEntries);
router.get("/stats", progressController.getStats);
router.put("/entries/:entryId", progressController.updateEntry);
router.delete("/entries/:entryId", progressController.deleteEntry);

export default router;
