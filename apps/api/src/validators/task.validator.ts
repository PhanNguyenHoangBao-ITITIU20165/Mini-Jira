import { Priority } from "@prisma/client";
import { z } from "zod";

export const taskIdParamSchema = z.object({
  taskId: z.string().min(1, "taskId is required"),
});

export const createTaskSchema = z.object({
  columnId: z.string().min(1, "columnId is required"),
  projectId: z.string().min(1, "projectId is required"),
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().max(5000).nullable().optional(),
  priority: z.nativeEnum(Priority).default(Priority.MEDIUM),
  assigneeId: z.string().min(1).nullable().optional(),
  dueDate: z.string().datetime({ offset: true }).nullable().optional(),
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().max(5000).nullable().optional(),
    priority: z.nativeEnum(Priority).optional(),
    assigneeId: z.string().min(1).nullable().optional(),
    dueDate: z.string().datetime({ offset: true }).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const moveTaskSchema = z.object({
  targetColumnId: z.string().min(1, "targetColumnId is required"),
  newPosition: z.number().finite("newPosition must be a finite number").nonnegative(),
});

export const createCommentSchema = z.object({
  content: z.string().trim().min(1, "Comment content is required").max(3000),
});

export const searchTasksQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  priority: z.nativeEnum(Priority).optional(),
  assigneeId: z.string().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type SearchTasksQuery = z.infer<typeof searchTasksQuerySchema>;
