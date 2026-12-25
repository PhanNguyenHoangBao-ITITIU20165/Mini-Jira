import { z } from "zod";

export const projectWorkspaceParamSchema = z.object({
  workspaceId: z.string().min(1, "workspaceId is required"),
});

export const projectIdParamSchema = z.object({
  projectId: z.string().min(1, "projectId is required"),
});

export const createProjectSchema = z.object({
  key: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,10}$/, "Project key must be 2-10 uppercase letters or numbers"),
  name: z.string().trim().min(2, "Project name must be at least 2 characters").max(120),
  description: z.string().trim().max(1000).optional(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
