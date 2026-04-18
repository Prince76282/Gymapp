import { Router } from "express";
import { authMiddleware } from "../middleware/auth";
import { authController } from "../controllers/authController";

const router = Router();

// Public
router.post("/register",        authController.register);
router.post("/login",           authController.login);
router.post("/refresh-token",   authController.refreshToken);
router.post("/forgot-password", authController.forgotPassword);
router.post("/reset-password",  authController.resetPassword);

// Protected
router.post("/logout",          authMiddleware, authController.logout);
router.get("/me",               authMiddleware, authController.getCurrentUser);
router.put("/profile",          authMiddleware, authController.updateProfile);
router.post("/change-password", authMiddleware, authController.changePassword);

export default router;
