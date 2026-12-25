import { Role } from "@prisma/client";
import { Router } from "express";
import { projectController } from "../controllers/project.controller";
import { authenticate } from "../middlewares/auth";
import { requireWorkspaceRole } from "../middlewares/rbac";
import { validateRequest } from "../middlewares/validate";
import {
  createProjectSchema,
  projectIdParamSchema,
  projectWorkspaceParamSchema,
} from "../validators/project.validator";

const router = Router();

router.use(authenticate);

router.get(
  "/workspace/:workspaceId",
  validateRequest({ params: projectWorkspaceParamSchema }),
  requireWorkspaceRole([Role.ADMIN, Role.MEMBER, Role.VIEWER]),
  projectController.listByWorkspace,
);

router.post(
  "/workspace/:workspaceId",
  validateRequest({ params: projectWorkspaceParamSchema, body: createProjectSchema }),
  requireWorkspaceRole([Role.ADMIN, Role.MEMBER]),
  projectController.create,
);

router.get(
  "/:projectId/board",
  validateRequest({ params: projectIdParamSchema }),
  requireWorkspaceRole([Role.ADMIN, Role.MEMBER, Role.VIEWER]),
  projectController.getBoard,
);

export { router as projectRoutes };
