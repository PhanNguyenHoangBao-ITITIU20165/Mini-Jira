import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env";
import { REFRESH_TOKEN_COOKIE } from "../middlewares/auth";
import { authService } from "../services/auth.service";
import { asyncHandler } from "../utils/asyncHandler";
import { parseDurationToMs } from "../utils/jwt";

const getRefreshCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: "lax",
  secure: env.COOKIE_SECURE || env.NODE_ENV === "production",
  maxAge: parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN),
  path: "/api/auth",
  ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
});

const clearRefreshCookie = (res: Response): void => {
  res.clearCookie(REFRESH_TOKEN_COOKIE, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.COOKIE_SECURE || env.NODE_ENV === "production",
    path: "/api/auth",
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  });
};

export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body);
    res.cookie(REFRESH_TOKEN_COOKIE, result.refreshToken, getRefreshCookieOptions());

    res.status(201).json({
      success: true,
      data: {
        user: result.user,
        workspace: result.defaultWorkspace,
        accessToken: result.accessToken,
      },
    });
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body);
    res.cookie(REFRESH_TOKEN_COOKIE, result.refreshToken, getRefreshCookieOptions());

    res.status(200).json({
      success: true,
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  }),

  refresh: asyncHandler(async (req: Request, res: Response) => {
    const cookieToken = req.cookies?.[REFRESH_TOKEN_COOKIE] as string | undefined;
    try {
      const result = await authService.refresh(cookieToken);
      res.cookie(REFRESH_TOKEN_COOKIE, result.refreshToken, getRefreshCookieOptions());

      res.status(200).json({
        success: true,
        data: {
          user: result.user,
          accessToken: result.accessToken,
        },
      });
    } catch (error) {
      clearRefreshCookie(res);
      throw error;
    }
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    const cookieToken = req.cookies?.[REFRESH_TOKEN_COOKIE] as string | undefined;
    await authService.logout(cookieToken);
    clearRefreshCookie(res);

    res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    const user = await authService.getMe(req.user!.id);

    res.status(200).json({
      success: true,
      data: { user },
    });
  }),
};
