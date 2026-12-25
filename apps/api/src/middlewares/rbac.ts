import type { Role } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";

const resolveWorkspaceId = async (req: Request): Promise<string | null> => {
  if (typeof req.params.workspaceId === "string" && req.params.workspaceId) {
    return req.params.workspaceId;
  }

  const projectId =
    (typeof req.params.projectId === "string" && req.params.projectId) ||
    (typeof req.body?.projectId === "string" && req.body.projectId) ||
    null;

  if (projectId) {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { workspaceId: true },
    });
    if (!project) {
      throw new AppError("Project not found", 404, "NOT_FOUND");
    }
    return project.workspaceId;
  }

  if (typeof req.params.taskId === "string" && req.params.taskId) {
    const task = await prisma.task.findUnique({
      where: { id: req.params.taskId },
      select: { project: { select: { workspaceId: true } } },
    });
    if (!task) {
      throw new AppError("Task not found", 404, "NOT_FOUND");
    }
    return task.project.workspaceId;
  }

  if (typeof req.body?.columnId === "string" && req.body.columnId) {
    const column = await prisma.column.findUnique({
      where: { id: req.body.columnId },
      select: { project: { select: { workspaceId: true } } },
    });
    if (!column) {
      throw new AppError("Column not found", 404, "NOT_FOUND");
    }
    return column.project.workspaceId;
  }

  return null;
};

/**
 * Enforce WorkspaceMember role on routes targeting a workspace, project, column, or task.
 */
export const requireWorkspaceRole = (allowedRoles: Role[]) => {
  return asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }

    const workspaceId = await resolveWorkspaceId(req);
    if (!workspaceId) {
      throw new AppError("Unable to resolve workspace for permission check", 400, "VALIDATION_ERROR");
    }

    const membership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId, userId },
      },
      select: { role: true },
    });

    if (!membership) {
      throw new AppError("You are not a member of this workspace", 403, "FORBIDDEN");
    }

    if (!allowedRoles.includes(membership.role)) {
      throw new AppError("Insufficient permissions for this action", 403, "FORBIDDEN");
    }

    req.workspaceId = workspaceId;
    req.workspaceRole = membership.role;
    next();
  });
};
