export const SOCKET_EVENTS = {
  // Client -> Server
  JOIN_PROJECT: "join:project",
  LEAVE_PROJECT: "leave:project",

  // Server -> Client
  TASK_CREATED: "task:created",
  TASK_UPDATED: "task:updated",
  TASK_MOVED: "task:moved",
  TASK_DELETED: "task:deleted",
  COMMENT_ADDED: "comment:added",
} as const;

export const getProjectRoom = (projectId: string): string => `project:${projectId}`;

export interface TaskMovedPayload {
  projectId: string;
  taskId: string;
  fromColumnId: string;
  toColumnId: string;
  position: number;
  actorId: string;
  timestamp: string;
}

export interface TaskDeletedPayload {
  projectId: string;
  taskId: string;
  columnId: string;
  actorId: string;
  timestamp: string;
}

export interface TaskEventPayload<T = unknown> {
  projectId: string;
  task: T;
  actorId: string;
  timestamp: string;
}

export interface CommentAddedPayload<T = unknown> {
  projectId: string;
  taskId: string;
  comment: T;
  actorId: string;
  timestamp: string;
}
