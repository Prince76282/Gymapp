import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';
import { cacheSet, cacheGet } from '../config/redis';

type Role = 'INDEPENDENT' | 'MEMBER' | 'TRAINER' | 'OWNER' | 'ADMIN';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your-refresh-secret';
const JWT_RESET_SECRET = process.env.JWT_RESET_SECRET || JWT_SECRET;
const TOKEN_EXPIRY = '24h';
const REFRESH_TOKEN_EXPIRY = '7d';
const PASSWORD_RESET_EXPIRY = '1h';
const VALID_ROLES = new Set<Role>(['INDEPENDENT', 'MEMBER', 'TRAINER', 'OWNER', 'ADMIN']);

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface DecodedToken {
  id: string;
  email: string;
  role: string;
}

const normalizeRole = (role?: string): Role => {
  const normalizedRole = role?.toUpperCase() as Role | undefined;
  return normalizedRole && VALID_ROLES.has(normalizedRole) ? normalizedRole : 'INDEPENDENT';
};

const getAuthUserPayload = async (userId: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    throw new Error('User not found');
  }

  const gymOwned = await prisma.gym.findUnique({
    where: { ownerId: userId },
    select: { id: true },
  });

  const membership = await prisma.membership.findFirst({
    where: { userId, status: 'ACTIVE' },
    select: { gymId: true },
    orderBy: { joinDate: 'desc' },
  });

  const trainerAssignment = await prisma.trainerAssignment.findFirst({
    where: { trainerId: userId },
    select: { gymId: true },
    orderBy: { assignedAt: 'desc' },
  });

  const gymId = gymOwned?.id ?? membership?.gymId ?? trainerAssignment?.gymId ?? undefined;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role,
    profileImage: user.profileImage,
    gymId,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

export const authService = {
  async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
  },

  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  },

  async getAuthUser(userId: string) {
    return getAuthUserPayload(userId);
  },

  generateTokens(userId: string, email: string, role: string): TokenPair {
    const accessToken = jwt.sign({ id: userId, email, role }, JWT_SECRET, {
      expiresIn: TOKEN_EXPIRY,
    });

    const refreshToken = jwt.sign({ id: userId }, JWT_REFRESH_SECRET, {
      expiresIn: REFRESH_TOKEN_EXPIRY,
    });

    return { accessToken, refreshToken };
  },

  verifyAccessToken(token: string): DecodedToken | null {
    try {
      return jwt.verify(token, JWT_SECRET) as DecodedToken;
    } catch {
      return null;
    }
  },

  verifyRefreshToken(token: string): { id: string } | null {
    try {
      return jwt.verify(token, JWT_REFRESH_SECRET) as { id: string };
    } catch {
      return null;
    }
  },

  async refreshAccessToken(refreshToken: string): Promise<TokenPair | null> {
    const decoded = this.verifyRefreshToken(refreshToken);
    if (!decoded) return null;

    const user = await prisma.user.findUnique({ where: { id: decoded.id } });

    if (!user) return null;

    return this.generateTokens(user.id, user.email, user.role);
  },

  async blacklistRefreshToken(token: string): Promise<void> {
    const decoded = this.verifyRefreshToken(token);
    if (decoded) {
      try {
        await cacheSet(`blacklist:${token}`, 'true', 7 * 24 * 60 * 60);
      } catch (error) {
        console.error('Failed to blacklist refresh token:', error);
      }
    }
  },

  async isTokenBlacklisted(token: string): Promise<boolean> {
    try {
      const cached = await cacheGet(`blacklist:${token}`);
      return cached === 'true';
    } catch {
      return false;
    }
  },

  generatePasswordResetToken(userId: string): string {
    return jwt.sign({ id: userId, type: 'password-reset' }, JWT_RESET_SECRET, {
      expiresIn: PASSWORD_RESET_EXPIRY,
    });
  },

  verifyPasswordResetToken(token: string): { id: string } | null {
    try {
      const decoded = jwt.verify(token, JWT_RESET_SECRET) as { id: string; type?: string };
      if (decoded.type !== 'password-reset') return null;
      return { id: decoded.id };
    } catch {
      return null;
    }
  },

  /** Issues a 15-min token proving the given email was verified via OTP */
  generateEmailVerifiedToken(email: string): string {
    return jwt.sign({ email, type: 'email-verified' }, JWT_SECRET, { expiresIn: '15m' });
  },

  verifyEmailVerifiedToken(token: string): { email: string } | null {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { email: string; type?: string };
      if (decoded.type !== 'email-verified') return null;
      return { email: decoded.email };
    } catch {
      return null;
    }
  },

  async registerUser(
    email: string,
    password: string,
    name: string,
    role: string = 'INDEPENDENT',
    phone?: string,
  ) {
    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      throw new Error('User already exists');
    }

    const passwordHash = await this.hashPassword(password);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        role: normalizeRole(role),
        phone,
      },
    });

    const { accessToken, refreshToken } = this.generateTokens(user.id, user.email, user.role);
    const authUser = await getAuthUserPayload(user.id);

    return { user: authUser, accessToken, refreshToken };
  },

  async loginUser(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      throw new Error('User not found');
    }

    const isPasswordValid = await this.comparePassword(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new Error('Invalid password');
    }

    const { accessToken, refreshToken } = this.generateTokens(user.id, user.email, user.role);
    const authUser = await getAuthUserPayload(user.id);

    return { user: authUser, accessToken, refreshToken };
  },
};
