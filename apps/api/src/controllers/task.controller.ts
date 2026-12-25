import type { Request, Response } from "express";
import { taskService } from "../services/task.service";
import { asyncHandler } from "../utils/asyncHandler";
import type { SearchTasksQuery } from "../validators/task.validator";

export const taskController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const task = await taskService.create(req.user!.id, req.body);

    res.status(201).json({
      success: true,
      data: task,
    });
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const task = await taskService.update(req.params.taskId, req.user!.id, req.body);

    res.status(200).json({
      success: true,
      data: task,
    });
  }),

  move: asyncHandler(async (req: Request, res: Response) => {
    const task = await taskService.move(req.params.taskId, req.user!.id, req.body);

    res.status(200).json({
      success: true,
      data: task,
    });
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const result = await taskService.remove(req.params.taskId, req.user!.id);

    res.status(200).json({
      success: true,
      data: result,
    });
  }),

  listComments: asyncHandler(async (req: Request, res: Response) => {
    const comments = await taskService.listComments(req.params.taskId);

    res.status(200).json({
      success: true,
      data: comments,
    });
  }),

  addComment: asyncHandler(async (req: Request, res: Response) => {
    const comment = await taskService.addComment(req.params.taskId, req.user!.id, req.body);

    res.status(201).json({
      success: true,
      data: comment,
    });
  }),

  searchByProject: asyncHandler(async (req: Request, res: Response) => {
    const result = await taskService.searchByProject(
      req.params.projectId,
      req.query as unknown as SearchTasksQuery,
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  }),
};
