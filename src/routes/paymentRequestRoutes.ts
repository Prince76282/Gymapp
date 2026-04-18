import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { requireRole } from '../middleware/roleCheck';
import { paymentRequestController } from '../controllers/paymentRequestController';
import { trainerPaymentController } from '../controllers/trainerPaymentController';

const router = Router();

// Payment Requests (owner → member)
router.post('/requests', authMiddleware, requireRole(['OWNER']), paymentRequestController.createRequest);
router.get('/requests', authMiddleware, requireRole(['OWNER']), paymentRequestController.getGymRequests);
router.get('/requests/mine', authMiddleware, paymentRequestController.getMyRequests);
router.patch('/requests/:requestId/cancel', authMiddleware, requireRole(['OWNER']), paymentRequestController.cancelRequest);
router.patch('/requests/:requestId/paid', authMiddleware, requireRole(['OWNER']), paymentRequestController.markPaid);

// Trainer Payments (owner → trainer)
router.post('/trainer-payments', authMiddleware, requireRole(['OWNER']), trainerPaymentController.payTrainer);
router.get('/trainer-payments', authMiddleware, requireRole(['OWNER']), trainerPaymentController.getTrainerPayments);
router.get('/trainer-payments/mine', authMiddleware, requireRole(['TRAINER']), trainerPaymentController.getMyPayments);

export default router;
