import type { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { emitToProject } from "../sockets";
import { SOCKET_EVENTS } from "../sockets/events";
import { AppError } from "../utils/AppError";
import { POSITION_STEP } from "../utils/position";
import type {
  CreateCommentInput,
  CreateTaskInput,
  MoveTaskInput,
  SearchTasksQuery,
  UpdateTaskInput,
} from "../validators/task.validator";

const taskInclude = {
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
} as const;

export const taskService = {
  async create(userId: string, input: CreateTaskInput) {
    const column = await prisma.column.findUnique({
      where: { id: input.columnId },
      select: { id: true, projectId: true },
    });

    if (!column || column.projectId !== input.projectId) {
      throw new AppError("Column does not belong to the specified project", 400, "INVALID_COLUMN");
    }

    const task = await prisma.$transaction(async (tx) => {
      const lastTask = await tx.task.findFirst({
        where: { columnId: input.columnId },
        orderBy: { position: "desc" },
        select: { position: true },
      });

      const position = (lastTask?.position ?? 0) + POSITION_STEP;

      const created = await tx.task.create({
        data: {
          projectId: input.projectId,
          columnId: input.columnId,
          reporterId: userId,
          assigneeId: input.assigneeId ?? null,
          title: input.title,
          description: input.description ?? null,
          priority: input.priority,
          position,
          dueDate: input.dueDate ? new Date(input.dueDate) : null,
        },
        include: taskInclude,
      });

      await tx.activityLog.create({
        data: {
          projectId: input.projectId,
          taskId: created.id,
          userId,
          action: "CREATED_TASK",
          metadata: {
            title: created.title,
            columnId: created.columnId,
            priority: created.priority,
          },
        },
      });

      return created;
    });

    emitToProject(task.projectId, SOCKET_EVENTS.TASK_CREATED, {
      projectId: task.projectId,
      task,
      actorId: userId,
      timestamp: new Date().toISOString(),
    });

    return task;
  },

  async update(taskId: string, userId: string, input: UpdateTaskInput) {
    const existing = await prisma.task.findUnique({
      where: { id: taskId },
      select: { id: true, projectId: true },
    });

    if (!existing) {
      throw new AppError("Task not found", 404, "NOT_FOUND");
    }

    const data: Prisma.TaskUncheckedUpdateInput = {};
    if (input.title !== undefined) data.title = input.title;
    if (input.description !== undefined) data.description = input.description;
    if (input.priority !== undefined) data.priority = input.priority;
    if (input.assigneeId !== undefined) data.assigneeId = input.assigneeId;
    if (input.dueDate !== undefined) {
      data.dueDate = input.dueDate ? new Date(input.dueDate) : null;
    }

    const task = await prisma.$transaction(async (tx) => {
      const updated = await tx.task.update({
        where: { id: taskId },
        data,
        include: taskInclude,
      });

      await tx.activityLog.create({
        data: {
          projectId: updated.projectId,
          taskId: updated.id,
          userId,
          action: "UPDATED_TASK",
          metadata: {
            updatedFields: Object.keys(data),
          },
        },
      });

      return updated;
    });

    emitToProject(task.projectId, SOCKET_EVENTS.TASK_UPDATED, {
      projectId: task.projectId,
      task,
      actorId: userId,
      timestamp: new Date().toISOString(),
    });

    return task;
  },

  async move(taskId: string, userId: string, input: MoveTaskInput) {
    const result = await prisma.$transaction(async (tx) => {
      const task = await tx.task.findUnique({
        where: { id: taskId },
        select: { id: true, projectId: true, columnId: true, position: true },
      });

      if (!task) {
        throw new AppError("Task not found", 404, "NOT_FOUND");
      }

      const targetColumn = await tx.column.findUnique({
        where: { id: input.targetColumnId },
        select: { id: true, projectId: true, title: true },
      });

      if (!targetColumn || targetColumn.projectId !== task.projectId) {
        throw new AppError("Target column does not belong to this project", 400, "INVALID_COLUMN");
      }

      const fromColumnId = task.columnId;

      const updated = await tx.task.update({
        where: { id: taskId },
        data: {
          columnId: input.targetColumnId,
          position: input.newPosition,
        },
        include: taskInclude,
      });

      await tx.activityLog.create({
        data: {
          projectId: task.projectId,
          taskId: task.id,
          userId,
          action: "MOVED_TASK",
          metadata: {
            fromColumnId,
            toColumnId: input.targetColumnId,
            toColumnTitle: targetColumn.title,
            newPosition: input.newPosition,
          },
        },
      });

      return { updated, fromColumnId };
    });

    emitToProject(result.updated.projectId, SOCKET_EVENTS.TASK_MOVED, {
      projectId: result.updated.projectId,
      taskId: result.updated.id,
      fromColumnId: result.fromColumnId,
      toColumnId: result.updated.columnId,
      position: result.updated.position,
      actorId: userId,
      timestamp: new Date().toISOString(),
    });

    return result.updated;
  },

  async remove(taskId: string, userId: string) {
    const existing = await prisma.task.findUnique({
      where: { id: taskId },
      select: { id: true, projectId: true, columnId: true, title: true },
    });

    if (!existing) {
      throw new AppError("Task not found", 404, "NOT_FOUND");
    }

    await prisma.$transaction(async (tx) => {
      await tx.activityLog.create({
        data: {
          projectId: existing.projectId,
          taskId: null,
          userId,
          action: "DELETED_TASK",
          metadata: {
            deletedTaskId: existing.id,
            title: existing.title,
            columnId: existing.columnId,
          },
        },
      });

      await tx.task.delete({ where: { id: taskId } });
    });

    emitToProject(existing.projectId, SOCKET_EVENTS.TASK_DELETED, {
      projectId: existing.projectId,
      taskId: existing.id,
      columnId: existing.columnId,
      actorId: userId,
      timestamp: new Date().toISOString(),
    });

    return { deleted: true, id: existing.id };
  },

  async listComments(taskId: string) {
    return prisma.comment.findMany({
      where: { taskId },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });
  },

  async addComment(taskId: string, userId: string, input: CreateCommentInput) {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      select: { id: true, projectId: true },
    });

    if (!task) {
      throw new AppError("Task not found", 404, "NOT_FOUND");
    }

    const comment = await prisma.$transaction(async (tx) => {
      const created = await tx.comment.create({
        data: {
          taskId,
          authorId: userId,
          content: input.content,
        },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
      });

      await tx.activityLog.create({
        data: {
          projectId: task.projectId,
          taskId,
          userId,
          action: "CREATED_COMMENT",
          metadata: {
            commentId: created.id,
            preview: created.content.slice(0, 80),
          },
        },
      });

      return created;
    });

    emitToProject(task.projectId, SOCKET_EVENTS.COMMENT_ADDED, {
      projectId: task.projectId,
      taskId,
      comment,
      actorId: userId,
      timestamp: new Date().toISOString(),
    });

    return comment;
  },

  async searchByProject(projectId: string, query: SearchTasksQuery) {
    const where: Prisma.TaskWhereInput = {
      projectId,
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.assigneeId ? { assigneeId: query.assigneeId } : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: "insensitive" } },
              { description: { contains: query.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.task.findMany({
        where,
        include: {
          ...taskInclude,
          column: {
            select: { id: true, title: true },
          },
        },
        orderBy: [{ columnId: "asc" }, { position: "asc" }],
        skip,
        take: query.limit,
      }),
      prisma.task.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  },
};
