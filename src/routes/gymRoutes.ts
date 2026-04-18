import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { requireRole } from '../middleware/roleCheck';
import { gymController } from '../controllers/gymController';

const router = Router();

// Search users
router.get('/search-users', authMiddleware, requireRole(['OWNER']), gymController.searchUsers);

// Owner shortcuts
router.get('/my-gym', authMiddleware, requireRole(['OWNER']), gymController.getMyGym);
router.get('/my-gym/payments', authMiddleware, requireRole(['OWNER']), gymController.getAllPayments);

// Gym CRUD
router.post('/gyms', authMiddleware, requireRole(['OWNER']), gymController.createGym);
router.get('/gyms/:gymId', gymController.getGym);
router.put('/gyms/:gymId', authMiddleware, requireRole(['OWNER']), gymController.updateGym);

// Members
router.get('/gyms/:gymId/members', authMiddleware, requireRole(['OWNER', 'TRAINER', 'MEMBER']), gymController.getMembers);
router.post('/gyms/:gymId/members', authMiddleware, requireRole(['OWNER']), gymController.addMember);
router.delete('/members/:memberId', authMiddleware, requireRole(['OWNER']), gymController.removeMember);

// Trainers
router.get('/gyms/:gymId/trainers', authMiddleware, requireRole(['OWNER', 'TRAINER', 'MEMBER']), gymController.getTrainers);
router.post('/gyms/:gymId/trainers', authMiddleware, requireRole(['OWNER']), gymController.addTrainer);
router.delete('/gyms/:gymId/trainers/:trainerId', authMiddleware, requireRole(['OWNER']), gymController.removeTrainer);
router.post('/gyms/:gymId/trainers/assign', authMiddleware, requireRole(['OWNER']), gymController.assignTrainer);

// Payments
router.post('/gyms/:gymId/payments', authMiddleware, requireRole(['OWNER']), gymController.recordPayment);
router.get('/members/:memberId/payments', authMiddleware, requireRole(['OWNER']), gymController.getMemberPayments);

// Member: own membership
router.get('/membership/current', authMiddleware, gymController.getCurrentMembership);

export default router;
