import { Role } from "@prisma/client";
import { Router } from "express";
import { taskController } from "../controllers/task.controller";
import { authenticate } from "../middlewares/auth";
import { requireWorkspaceRole } from "../middlewares/rbac";
import { validateRequest } from "../middlewares/validate";
import { projectIdParamSchema } from "../validators/project.validator";
import {
  createCommentSchema,
  createTaskSchema,
  moveTaskSchema,
  searchTasksQuerySchema,
  taskIdParamSchema,
  updateTaskSchema,
} from "../validators/task.validator";

const router = Router();

router.use(authenticate);

router.get(
  "/project/:projectId/search",
  validateRequest({ params: projectIdParamSchema, query: searchTasksQuerySchema }),
  requireWorkspaceRole([Role.ADMIN, Role.MEMBER, Role.VIEWER]),
  taskController.searchByProject,
);

router.post(
  "/",
  validateRequest({ body: createTaskSchema }),
  requireWorkspaceRole([Role.ADMIN, Role.MEMBER]),
  taskController.create,
);

router.patch(
  "/:taskId",
  validateRequest({ params: taskIdParamSchema, body: updateTaskSchema }),
  requireWorkspaceRole([Role.ADMIN, Role.MEMBER]),
  taskController.update,
);

router.patch(
  "/:taskId/move",
  validateRequest({ params: taskIdParamSchema, body: moveTaskSchema }),
  requireWorkspaceRole([Role.ADMIN, Role.MEMBER]),
  taskController.move,
);

router.delete(
  "/:taskId",
  validateRequest({ params: taskIdParamSchema }),
  requireWorkspaceRole([Role.ADMIN, Role.MEMBER]),
  taskController.remove,
);

router.get(
  "/:taskId/comments",
  validateRequest({ params: taskIdParamSchema }),
  requireWorkspaceRole([Role.ADMIN, Role.MEMBER, Role.VIEWER]),
  taskController.listComments,
);

router.post(
  "/:taskId/comments",
  validateRequest({ params: taskIdParamSchema, body: createCommentSchema }),
  requireWorkspaceRole([Role.ADMIN, Role.MEMBER]),
  taskController.addComment,
);

export { router as taskRoutes };
