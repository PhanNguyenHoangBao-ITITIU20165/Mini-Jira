import crypto from "crypto";
import { Role } from "@prisma/client";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";
import type { CreateWorkspaceInput, InviteMemberInput } from "../validators/workspace.validator";

const slugify = (name: string): string => {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 45);
  return `${base || "workspace"}-${crypto.randomBytes(3).toString("hex")}`;
};

export const workspaceService = {
  async listForUser(userId: string) {
    const memberships = await prisma.workspaceMember.findMany({
      where: { userId },
      include: {
        workspace: {
          include: {
            _count: {
              select: {
                members: true,
                projects: true,
              },
            },
          },
        },
      },
      orderBy: { joinedAt: "asc" },
    });

    return memberships.map((m) => ({
      id: m.workspace.id,
      name: m.workspace.name,
      slug: m.workspace.slug,
      ownerId: m.workspace.ownerId,
      createdAt: m.workspace.createdAt,
      role: m.role,
      joinedAt: m.joinedAt,
      memberCount: m.workspace._count.members,
      projectCount: m.workspace._count.projects,
    }));
  },

  async create(userId: string, input: CreateWorkspaceInput) {
    const slug = input.slug ?? slugify(input.name);

    const workspace = await prisma.workspace.create({
      data: {
        name: input.name,
        slug,
        ownerId: userId,
        members: {
          create: {
            userId,
            role: Role.ADMIN,
          },
        },
      },
      include: {
        members: {
          where: { userId },
          select: { role: true },
        },
      },
    });

    return {
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      ownerId: workspace.ownerId,
      createdAt: workspace.createdAt,
      role: workspace.members[0]?.role ?? Role.ADMIN,
    };
  },

  async listMembers(workspaceId: string) {
    return prisma.workspaceMember.findMany({
      where: { workspaceId },
      select: {
        id: true,
        role: true,
        joinedAt: true,
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { joinedAt: "asc" },
    });
  },

  async inviteMember(workspaceId: string, input: InviteMemberInput) {
    const user = await prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      select: { id: true, email: true, name: true, avatarUrl: true },
    });

    if (!user) {
      throw new AppError("User with this email does not exist", 404, "USER_NOT_FOUND");
    }

    const existing = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId, userId: user.id },
      },
    });

    if (existing) {
      throw new AppError("User is already a member of this workspace", 409, "ALREADY_MEMBER");
    }

    return prisma.workspaceMember.create({
      data: {
        workspaceId,
        userId: user.id,
        role: input.role,
      },
      select: {
        id: true,
        role: true,
        joinedAt: true,
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
    });
  },
};
