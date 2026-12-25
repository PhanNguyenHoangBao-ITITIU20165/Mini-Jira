import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";
import { verifyAccessToken } from "../utils/jwt";

export const REFRESH_TOKEN_COOKIE = "refreshToken";

/**
 * Verify JWT Access Token from `Authorization: Bearer <token>` header.
 * Attaches `req.user = { id, email, name }`.
 */
export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : undefined;

  if (!token) {
    return next(new AppError("Authentication required", 401, "UNAUTHORIZED"));
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
    };
    return next();
  } catch {
    return next(new AppError("Access token expired or invalid", 401, "TOKEN_EXPIRED"));
  }
};

export const requireAuth = authenticate;
