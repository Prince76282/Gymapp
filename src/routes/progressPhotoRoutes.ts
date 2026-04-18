import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { progressPhotoController } from '../controllers/progressPhotoController';

const router = Router();

router.post('/', authMiddleware, progressPhotoController.uploadPhoto);
router.get('/', authMiddleware, progressPhotoController.getMyPhotos);
router.delete('/:photoId', authMiddleware, progressPhotoController.deletePhoto);

export default router;
