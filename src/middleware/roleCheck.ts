import { Response, NextFunction } from "express";
import { AuthRequest } from "./auth";

export const requireRole = (allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: `Forbidden. Required role: ${allowedRoles.join(", ")}`,
      });
      return;
    }

    next();
  };
};

export const requireSelf = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const targetUserId = req.params.userId;
  if (req.user.id !== targetUserId && req.user.role !== "ADMIN") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  next();
};
