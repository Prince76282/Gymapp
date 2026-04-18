import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { authService } from '../services/authService';
import { emailService } from '../services/emailService';
import { asyncHandler } from '../middleware/errorHandler';
import prisma from '../lib/prisma';

export const authController = {
  /* ── REGISTER → create account + return tokens immediately ─ */
  register: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { email, password, name, role, phone } = req.body;
    if (!email || !password || !name) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    const result = await authService.registerUser(email, password, name, role, phone);

    // Mark verified immediately — no OTP required
    await prisma.user.update({
      where: { id: result.user.id },
      data: { isVerified: true },
    });

    const { accessToken, refreshToken } = authService.generateTokens(
      result.user.id, email, result.user.role as string,
    );
    const safeUser = await authService.getAuthUser(result.user.id);

    emailService.sendWelcomeEmail(email, name).catch(() => {});

    res.status(201).json({ user: safeUser, accessToken, refreshToken });
  }),

  /* ── LOGIN ──────────────────────────────────────────────── */
  login: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Missing email or password' });
      return;
    }
    const result = await authService.loginUser(email, password);
    res.json(result);
  }),

  /* ── REFRESH TOKEN ──────────────────────────────────────── */
  refreshToken: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { refreshToken } = req.body;
    if (!refreshToken) { res.status(400).json({ error: 'Missing refresh token' }); return; }
    const tokens = await authService.refreshAccessToken(refreshToken);
    if (!tokens) { res.status(401).json({ error: 'Invalid refresh token' }); return; }
    res.json(tokens);
  }),

  /* ── FORGOT PASSWORD → send reset token to email ───────── */
  forgotPassword: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { email } = req.body;
    if (!email) { res.status(400).json({ error: 'Email is required' }); return; }

    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      const resetToken = authService.generatePasswordResetToken(user.id);
      // Log to console (configures to email when SMTP is set up)
      emailService.sendPasswordResetTokenEmail(email, user.name, resetToken).catch(() => {});
    }

    // Always respond the same way (don't leak whether email exists)
    res.json({ message: 'If that email is registered, password reset instructions have been sent.' });
  }),

  /* ── RESET PASSWORD ─────────────────────────────────────── */
  resetPassword: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { token, password } = req.body;
    if (!token || !password) { res.status(400).json({ error: 'Missing token or password' }); return; }
    if (password.length < 6) { res.status(400).json({ error: 'Password must be at least 6 characters' }); return; }

    const decoded = authService.verifyPasswordResetToken(token);
    if (!decoded) { res.status(400).json({ error: 'Invalid or expired reset token' }); return; }

    const passwordHash = await authService.hashPassword(password);
    await prisma.user.update({
      where: { id: decoded.id },
      data: { passwordHash, resetOtp: null, resetOtpExpiry: null },
    });

    res.json({ message: 'Password reset successfully. You can now log in.' });
  }),

  /* ── LOGOUT ─────────────────────────────────────────────── */
  logout: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { refreshToken } = req.body;
    if (refreshToken) await authService.blacklistRefreshToken(refreshToken);
    res.json({ message: 'Logged out successfully' });
  }),

  /* ── GET CURRENT USER ───────────────────────────────────── */
  getCurrentUser: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const user = await authService.getAuthUser(req.user.id);
    res.json(user);
  }),

  /* ── UPDATE PROFILE ─────────────────────────────────────── */
  updateProfile: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const {
      name, phone, profileImage,
      goalCalories, goalProtein, goalCarbs, goalFats,
      fitnessGoal, targetWeight, height, weight, age, gender, activityLevel,
    } = req.body;

    const updates: any = {};
    if (name) updates.name = name;
    if (phone !== undefined) updates.phone = phone || null;
    if (profileImage !== undefined) updates.profileImage = profileImage || null;
    if (goalCalories !== undefined) updates.goalCalories = Number(goalCalories) || null;
    if (goalProtein !== undefined) updates.goalProtein = Number(goalProtein) || null;
    if (goalCarbs !== undefined) updates.goalCarbs = Number(goalCarbs) || null;
    if (goalFats !== undefined) updates.goalFats = Number(goalFats) || null;
    if (fitnessGoal !== undefined) updates.fitnessGoal = fitnessGoal || null;
    if (targetWeight !== undefined) updates.targetWeight = Number(targetWeight) || null;
    if (height !== undefined) updates.height = Number(height) || null;
    if (weight !== undefined) updates.weight = Number(weight) || null;
    if (age !== undefined) updates.age = Number(age) || null;
    if (gender !== undefined) updates.gender = gender || null;
    if (activityLevel !== undefined) updates.activityLevel = activityLevel || null;

    await prisma.user.update({ where: { id: req.user.id }, data: updates });
    const updated = await authService.getAuthUser(req.user.id);
    res.json(updated);
  }),

  /* ── CHANGE PASSWORD ────────────────────────────────────── */
  changePassword: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized' }); return; }
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) { res.status(400).json({ error: 'Missing password fields' }); return; }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) { res.status(404).json({ error: 'User not found' }); return; }

    const isValid = await authService.comparePassword(oldPassword, user.passwordHash);
    if (!isValid) { res.status(401).json({ error: 'Invalid current password' }); return; }

    const newHash = await authService.hashPassword(newPassword);
    await prisma.user.update({ where: { id: req.user.id }, data: { passwordHash: newHash } });
    res.json({ message: 'Password changed successfully' });
  }),
};
