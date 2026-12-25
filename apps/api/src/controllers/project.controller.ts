import type { Request, Response } from "express";
import { projectService } from "../services/project.service";
import { asyncHandler } from "../utils/asyncHandler";

export const projectController = {
  listByWorkspace: asyncHandler(async (req: Request, res: Response) => {
    const projects = await projectService.listByWorkspace(req.params.workspaceId);

    res.status(200).json({
      success: true,
      data: projects,
    });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const project = await projectService.create(req.params.workspaceId, req.body);

    res.status(201).json({
      success: true,
      data: project,
    });
  }),

  getBoard: asyncHandler(async (req: Request, res: Response) => {
    const board = await projectService.getBoard(req.params.projectId);

    res.status(200).json({
      success: true,
      data: board,
    });
  }),
};
