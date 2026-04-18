import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import prisma from '../lib/prisma';

export const progressPhotoController = {
  uploadPhoto: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { imageUrl, caption, date } = req.body;
    if (!imageUrl) { res.status(400).json({ error: 'imageUrl is required' }); return; }
    const photo = await prisma.progressPhoto.create({
      data: {
        imageUrl,
        caption: caption ?? null,
        date: date ? new Date(date) : new Date(),
        userId: req.user.id,
      },
    });
    res.status(201).json(photo);
  }),

  getMyPhotos: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const photos = await prisma.progressPhoto.findMany({
      where: { userId: req.user.id },
      orderBy: { date: 'asc' },
    });
    res.json(photos);
  }),

  deletePhoto: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { photoId } = req.params;
    const photo = await prisma.progressPhoto.findUnique({ where: { id: photoId } });
    if (!photo || photo.userId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden' }); return;
    }
    await prisma.progressPhoto.delete({ where: { id: photoId } });
    res.json({ message: 'Deleted' });
  }),
};
