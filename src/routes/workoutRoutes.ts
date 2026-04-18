import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { workoutController } from '../controllers/workoutController';

const router = Router();

router.use(authMiddleware);

router.post('/entries', workoutController.addEntry);
router.get('/entries', workoutController.getEntries);
router.put('/entries/:entryId', workoutController.updateEntry);
router.delete('/entries/:entryId', workoutController.deleteEntry);

export default router;
