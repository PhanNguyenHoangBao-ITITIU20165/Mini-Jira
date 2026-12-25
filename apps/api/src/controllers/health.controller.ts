import type { Request, Response } from "express";
import { prisma } from "../config/prisma";
import { asyncHandler } from "../utils/asyncHandler";

export const getHealth = asyncHandler(async (_req: Request, res: Response) => {
  let dbStatus: "connected" | "disconnected" = "disconnected";

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = "connected";
  } catch {
    dbStatus = "disconnected";
  }

  res.status(200).json({
    success: true,
    data: {
      service: "mini-jira-api",
      status: "ok",
      database: dbStatus,
      timestamp: new Date().toISOString(),
    },
  });
});
