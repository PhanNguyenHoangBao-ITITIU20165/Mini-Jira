import { Router } from "express";
import { getHealth } from "../controllers/health.controller";
import { authRoutes } from "./auth.routes";
import { projectRoutes } from "./project.routes";
import { taskRoutes } from "./task.routes";
import { workspaceRoutes } from "./workspace.routes";

const router = Router();

router.get("/health", getHealth);
router.use("/auth", authRoutes);
router.use("/workspaces", workspaceRoutes);
router.use("/projects", projectRoutes);
router.use("/tasks", taskRoutes);

export { router as apiRouter };
