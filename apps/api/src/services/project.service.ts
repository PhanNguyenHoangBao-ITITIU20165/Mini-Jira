import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";
import type { CreateProjectInput } from "../validators/project.validator";

const DEFAULT_COLUMNS = [
  { title: "To Do", position: 1000 },
  { title: "In Progress", position: 2000 },
  { title: "Done", position: 3000 },
] as const;

export const projectService = {
  async listByWorkspace(workspaceId: string) {
    return prisma.project.findMany({
      where: { workspaceId },
      include: {
        _count: {
          select: {
            columns: true,
            tasks: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  async create(workspaceId: string, input: CreateProjectInput) {
    return prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          workspaceId,
          key: input.key,
          name: input.name,
          description: input.description,
          columns: {
            create: DEFAULT_COLUMNS.map((col) => ({
              title: col.title,
              position: col.position,
            })),
          },
        },
        include: {
          columns: {
            orderBy: { position: "asc" },
          },
        },
      });

      return project;
    });
  },

  async getBoard(projectId: string) {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        columns: {
          orderBy: { position: "asc" },
          include: {
            tasks: {
              orderBy: { position: "asc" },
              include: {
                assignee: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    avatarUrl: true,
                  },
                },
                _count: {
                  select: {
                    comments: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!project) {
      throw new AppError("Project not found", 404, "NOT_FOUND");
    }

    return project;
  },
};
