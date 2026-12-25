import type { Request, Response } from "express";
import { workspaceService } from "../services/workspace.service";
import { asyncHandler } from "../utils/asyncHandler";

export const workspaceController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const workspaces = await workspaceService.listForUser(req.user!.id);

    res.status(200).json({
      success: true,
      data: workspaces,
    });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const workspace = await workspaceService.create(req.user!.id, req.body);

    res.status(201).json({
      success: true,
      data: workspace,
    });
  }),

  listMembers: asyncHandler(async (req: Request, res: Response) => {
    const members = await workspaceService.listMembers(req.params.workspaceId);

    res.status(200).json({
      success: true,
      data: members,
    });
  }),

  inviteMember: asyncHandler(async (req: Request, res: Response) => {
    const member = await workspaceService.inviteMember(req.params.workspaceId, req.body);

    res.status(201).json({
      success: true,
      data: member,
    });
  }),
};
