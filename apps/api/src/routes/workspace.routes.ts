import { Role } from "@prisma/client";
import { Router } from "express";
import { workspaceController } from "../controllers/workspace.controller";
import { authenticate } from "../middlewares/auth";
import { requireWorkspaceRole } from "../middlewares/rbac";
import { validateRequest } from "../middlewares/validate";
import {
  createWorkspaceSchema,
  inviteMemberSchema,
  workspaceIdParamSchema,
} from "../validators/workspace.validator";

const router = Router();

router.use(authenticate);

router.get("/", workspaceController.list);
router.post("/", validateRequest({ body: createWorkspaceSchema }), workspaceController.create);

router.get(
  "/:workspaceId/members",
  validateRequest({ params: workspaceIdParamSchema }),
  requireWorkspaceRole([Role.ADMIN, Role.MEMBER, Role.VIEWER]),
  workspaceController.listMembers,
);

router.post(
  "/:workspaceId/members",
  validateRequest({ params: workspaceIdParamSchema, body: inviteMemberSchema }),
  requireWorkspaceRole([Role.ADMIN]),
  workspaceController.inviteMember,
);

export { router as workspaceRoutes };
