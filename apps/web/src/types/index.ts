export type Role = "ADMIN" | "MEMBER" | "VIEWER";

export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type SocketConnectionStatus = "live" | "reconnecting" | "offline";

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface TaskAssignee {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  createdAt: string;
  role: Role;
  joinedAt?: string;
  memberCount?: number;
  projectCount?: number;
}

export interface WorkspaceMember {
  id: string;
  role: Role;
  joinedAt: string;
  user: TaskAssignee;
}

export interface ProjectSummary {
  id: string;
  workspaceId: string;
  key: string;
  name: string;
  description: string | null;
  createdAt: string;
  _count?: {
    columns: number;
    tasks: number;
  };
}

export interface Task {
  id: string;
  columnId: string;
  projectId: string;
  assigneeId: string | null;
  reporterId: string;
  title: string;
  description: string | null;
  priority: Priority;
  position: number;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  assignee?: TaskAssignee | null;
  _count?: {
    comments: number;
  };
}

export interface Column {
  id: string;
  projectId: string;
  title: string;
  position: number;
  tasks: Task[];
}

export interface BoardProject {
  id: string;
  workspaceId: string;
  key: string;
  name: string;
  description: string | null;
  createdAt: string;
  columns: Column[];
}

export interface Comment {
  id: string;
  taskId: string;
  authorId: string;
  content: string;
  createdAt: string;
  author: TaskAssignee;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
}

export interface BoardFilters {
  q: string;
  priority: Priority | "ALL";
  assigneeId: string | "ALL" | "UNASSIGNED";
}
