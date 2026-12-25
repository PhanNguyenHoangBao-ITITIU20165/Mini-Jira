import { Role } from "@prisma/client";
import { z } from "zod";

export const workspaceIdParamSchema = z.object({
  workspaceId: z.string().min(1, "workspaceId is required"),
});

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2, "Workspace name must be at least 2 characters").max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and hyphens")
    .min(2)
    .max(60)
    .optional(),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  role: z.nativeEnum(Role).default(Role.MEMBER),
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
