import { create } from "zustand";
import { api, getErrorMessage } from "@/services/api";
import { useToastStore } from "@/stores/useToastStore";
import type {
  ApiSuccess,
  BoardFilters,
  BoardProject,
  Column,
  Comment,
  Priority,
  ProjectSummary,
  Role,
  Task,
  WorkspaceMember,
  WorkspaceSummary,
} from "@/types";

interface CreateTaskPayload {
  projectId: string;
  columnId: string;
  title: string;
  description?: string | null;
  priority: Priority;
  assigneeId?: string | null;
  dueDate?: string | null;
}

interface UpdateTaskPayload {
  title?: string;
  description?: string | null;
  priority?: Priority;
  assigneeId?: string | null;
  dueDate?: string | null;
}

interface CreateProjectPayload {
  key: string;
  name: string;
  description?: string;
}

interface BoardState {
  workspaces: WorkspaceSummary[];
  activeWorkspaceId: string | null;
  members: WorkspaceMember[];
  projects: ProjectSummary[];
  activeProject: BoardProject | null;
  columns: Column[];
  selectedTaskId: string | null;
  commentsByTask: Record<string, Comment[]>;
  isLoadingWorkspaces: boolean;
  isLoadingBoard: boolean;
  isLoadingComments: boolean;
  filters: BoardFilters;

  // Derived helper
  getActiveRole: () => Role | null;
  getTaskById: (taskId: string) => Task | null;

  // Data loading
  loadWorkspaces: () => Promise<void>;
  selectWorkspace: (workspaceId: string) => Promise<void>;
  createWorkspace: (name: string) => Promise<void>;
  createProject: (payload: CreateProjectPayload) => Promise<void>;
  loadBoard: (projectId: string) => Promise<void>;

  // UI state
  setSelectedTaskId: (taskId: string | null) => void;
  setFilters: (patch: Partial<BoardFilters>) => void;
  resetFilters: () => void;

  // Task CRUD & Optimistic move
  createTask: (payload: CreateTaskPayload) => Promise<Task | null>;
  updateTask: (taskId: string, payload: UpdateTaskPayload) => Promise<Task | null>;
  deleteTask: (taskId: string) => Promise<boolean>;
  moveTaskOptimistic: (taskId: string, targetColumnId: string, newPosition: number) => Promise<void>;

  // Comments
  loadComments: (taskId: string) => Promise<void>;
  addComment: (taskId: string, content: string) => Promise<boolean>;

  // Real-time socket handlers (with deduplication)
  applySocketTaskCreated: (task: Task) => void;
  applySocketTaskUpdated: (task: Task) => void;
  applySocketTaskMoved: (payload: {
    taskId: string;
    fromColumnId: string;
    toColumnId: string;
    position: number;
  }) => void;
  applySocketTaskDeleted: (taskId: string) => void;
  applySocketCommentAdded: (taskId: string, comment: Comment) => void;

  resetAll: () => void;
}

const sortTasks = (tasks: Task[]): Task[] =>
  [...tasks].sort((a, b) => a.position - b.position);

const defaultFilters: BoardFilters = {
  q: "",
  priority: "ALL",
  assigneeId: "ALL",
};

export const useBoardStore = create<BoardState>((set, get) => ({
  workspaces: [],
  activeWorkspaceId: null,
  members: [],
  projects: [],
  activeProject: null,
  columns: [],
  selectedTaskId: null,
  commentsByTask: {},
  isLoadingWorkspaces: false,
  isLoadingBoard: false,
  isLoadingComments: false,
  filters: { ...defaultFilters },

  getActiveRole: () => {
    const { workspaces, activeWorkspaceId } = get();
    return workspaces.find((w) => w.id === activeWorkspaceId)?.role ?? null;
  },

  getTaskById: (taskId) => {
    for (const col of get().columns) {
      const found = col.tasks.find((t) => t.id === taskId);
      if (found) return found;
    }
    return null;
  },

  loadWorkspaces: async () => {
    set({ isLoadingWorkspaces: true });
    try {
      const res = await api.get<ApiSuccess<WorkspaceSummary[]>>("/workspaces");
      const workspaces = res.data.data;
      set({ workspaces, isLoadingWorkspaces: false });

      if (workspaces.length > 0) {
        const currentId = get().activeWorkspaceId;
        const targetId = workspaces.some((w) => w.id === currentId) ? currentId! : workspaces[0].id;
        await get().selectWorkspace(targetId);
      } else {
        set({
          activeWorkspaceId: null,
          members: [],
          projects: [],
          activeProject: null,
          columns: [],
        });
      }
    } catch (error) {
      set({ isLoadingWorkspaces: false });
      useToastStore.getState().addToast(getErrorMessage(error, "Failed to load workspaces"), "error");
    }
  },

  selectWorkspace: async (workspaceId) => {
    set({ activeWorkspaceId: workspaceId, selectedTaskId: null });
    try {
      const [projectsRes, membersRes] = await Promise.all([
        api.get<ApiSuccess<ProjectSummary[]>>(`/projects/workspace/${workspaceId}`),
        api.get<ApiSuccess<WorkspaceMember[]>>(`/workspaces/${workspaceId}/members`),
      ]);

      const projects = projectsRes.data.data;
      const members = membersRes.data.data;
      set({ projects, members });

      if (projects.length > 0) {
        await get().loadBoard(projects[0].id);
      } else {
        set({ activeProject: null, columns: [] });
      }
    } catch (error) {
      useToastStore.getState().addToast(getErrorMessage(error, "Failed to load workspace"), "error");
    }
  },

  createWorkspace: async (name) => {
    try {
      const res = await api.post<ApiSuccess<WorkspaceSummary>>("/workspaces", { name });
      const created = res.data.data;
      set((state) => ({ workspaces: [...state.workspaces, created] }));
      await get().selectWorkspace(created.id);
      useToastStore.getState().addToast(`Workspace "${created.name}" created`, "success");
    } catch (error) {
      useToastStore.getState().addToast(getErrorMessage(error, "Failed to create workspace"), "error");
    }
  },

  createProject: async (payload) => {
    const workspaceId = get().activeWorkspaceId;
    if (!workspaceId) return;
    try {
      const res = await api.post<ApiSuccess<BoardProject>>(
        `/projects/workspace/${workspaceId}`,
        payload,
      );
      const created = res.data.data;
      set((state) => ({
        projects: [
          {
            id: created.id,
            workspaceId: created.workspaceId,
            key: created.key,
            name: created.name,
            description: created.description,
            createdAt: created.createdAt,
            _count: { columns: created.columns.length, tasks: 0 },
          },
          ...state.projects,
        ],
      }));
      await get().loadBoard(created.id);
      useToastStore.getState().addToast(`Project "${created.name}" created`, "success");
    } catch (error) {
      useToastStore.getState().addToast(getErrorMessage(error, "Failed to create project"), "error");
    }
  },

  loadBoard: async (projectId) => {
    set({ isLoadingBoard: true, selectedTaskId: null });
    try {
      const res = await api.get<ApiSuccess<BoardProject>>(`/projects/${projectId}/board`);
      const board = res.data.data;
      set({
        activeProject: board,
        columns: board.columns.map((col) => ({
          ...col,
          tasks: sortTasks(col.tasks),
        })),
        isLoadingBoard: false,
      });
    } catch (error) {
      set({ isLoadingBoard: false });
      useToastStore.getState().addToast(getErrorMessage(error, "Failed to load project board"), "error");
    }
  },

  setSelectedTaskId: (taskId) => {
    set({ selectedTaskId: taskId });
    if (taskId) {
      void get().loadComments(taskId);
    }
  },

  setFilters: (patch) => set((state) => ({ filters: { ...state.filters, ...patch } })),

  resetFilters: () => set({ filters: { ...defaultFilters } }),

  createTask: async (payload) => {
    try {
      const res = await api.post<ApiSuccess<Task>>("/tasks", payload);
      const created = res.data.data;
      get().applySocketTaskCreated(created);
      useToastStore.getState().addToast("Task created", "success");
      return created;
    } catch (error) {
      useToastStore.getState().addToast(getErrorMessage(error, "Failed to create task"), "error");
      return null;
    }
  },

  updateTask: async (taskId, payload) => {
    try {
      const res = await api.patch<ApiSuccess<Task>>(`/tasks/${taskId}`, payload);
      const updated = res.data.data;
      get().applySocketTaskUpdated(updated);
      return updated;
    } catch (error) {
      useToastStore.getState().addToast(getErrorMessage(error, "Failed to update task"), "error");
      return null;
    }
  },

  deleteTask: async (taskId) => {
    try {
      await api.delete(`/tasks/${taskId}`);
      get().applySocketTaskDeleted(taskId);
      useToastStore.getState().addToast("Task deleted", "info");
      return true;
    } catch (error) {
      useToastStore.getState().addToast(getErrorMessage(error, "Failed to delete task"), "error");
      return false;
    }
  },

  moveTaskOptimistic: async (taskId, targetColumnId, newPosition) => {
    const previousColumns = get().columns;
    const task = get().getTaskById(taskId);
    if (!task) return;

    // 1. Optimistic UI update immediately
    const movedTask: Task = {
      ...task,
      columnId: targetColumnId,
      position: newPosition,
    };

    const nextColumns = previousColumns.map((col) => {
      const withoutTask = col.tasks.filter((t) => t.id !== taskId);
      if (col.id === targetColumnId) {
        return {
          ...col,
          tasks: sortTasks([...withoutTask, movedTask]),
        };
      }
      return {
        ...col,
        tasks: withoutTask,
      };
    });

    set({ columns: nextColumns });

    // 2. Persist to server, rollback cleanly if request fails (e.g., offline or 403)
    try {
      await api.patch(`/tasks/${taskId}/move`, {
        targetColumnId,
        newPosition,
      });
    } catch (error) {
      set({ columns: previousColumns });
      useToastStore
        .getState()
        .addToast(getErrorMessage(error, "Move failed — reverted to previous position"), "error");
    }
  },

  loadComments: async (taskId) => {
    set({ isLoadingComments: true });
    try {
      const res = await api.get<ApiSuccess<Comment[]>>(`/tasks/${taskId}/comments`);
      set((state) => ({
        commentsByTask: {
          ...state.commentsByTask,
          [taskId]: res.data.data,
        },
        isLoadingComments: false,
      }));
    } catch {
      set({ isLoadingComments: false });
    }
  },

  addComment: async (taskId, content) => {
    try {
      const res = await api.post<ApiSuccess<Comment>>(`/tasks/${taskId}/comments`, { content });
      get().applySocketCommentAdded(taskId, res.data.data);
      return true;
    } catch (error) {
      useToastStore.getState().addToast(getErrorMessage(error, "Failed to post comment"), "error");
      return false;
    }
  },

  // --- Socket event handlers with deduplication ---

  applySocketTaskCreated: (task) => {
    set((state) => {
      // Deduplicate if task already exists in any column
      const exists = state.columns.some((col) => col.tasks.some((t) => t.id === task.id));
      if (exists) return state;

      return {
        columns: state.columns.map((col) =>
          col.id === task.columnId
            ? { ...col, tasks: sortTasks([...col.tasks, task]) }
            : col,
        ),
      };
    });
  },

  applySocketTaskUpdated: (task) => {
    set((state) => ({
      columns: state.columns.map((col) => ({
        ...col,
        tasks: col.tasks.map((t) => (t.id === task.id ? { ...t, ...task } : t)),
      })),
    }));
  },

  applySocketTaskMoved: ({ taskId, toColumnId, position }) => {
    set((state) => {
      let existingTask: Task | null = null;
      for (const col of state.columns) {
        const found = col.tasks.find((t) => t.id === taskId);
        if (found) {
          existingTask = found;
          break;
        }
      }
      if (!existingTask) return state;

      // Deduplication: skip re-render if optimistic state already matches server event
      if (
        existingTask.columnId === toColumnId &&
        Math.abs(existingTask.position - position) < 0.00001
      ) {
        return state;
      }

      const movedTask: Task = {
        ...existingTask,
        columnId: toColumnId,
        position,
      };

      return {
        columns: state.columns.map((col) => {
          const withoutTask = col.tasks.filter((t) => t.id !== taskId);
          if (col.id === toColumnId) {
            return { ...col, tasks: sortTasks([...withoutTask, movedTask]) };
          }
          return { ...col, tasks: withoutTask };
        }),
      };
    });
  },

  applySocketTaskDeleted: (taskId) => {
    set((state) => ({
      selectedTaskId: state.selectedTaskId === taskId ? null : state.selectedTaskId,
      columns: state.columns.map((col) => ({
        ...col,
        tasks: col.tasks.filter((t) => t.id !== taskId),
      })),
    }));
  },

  applySocketCommentAdded: (taskId, comment) => {
    set((state) => {
      const existing = state.commentsByTask[taskId] ?? [];
      // Deduplicate comment by ID
      if (existing.some((c) => c.id === comment.id)) {
        return state;
      }

      return {
        commentsByTask: {
          ...state.commentsByTask,
          [taskId]: [...existing, comment],
        },
        columns: state.columns.map((col) => ({
          ...col,
          tasks: col.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  _count: { comments: (t._count?.comments ?? 0) + 1 },
                }
              : t,
          ),
        })),
      };
    });
  },

  resetAll: () =>
    set({
      workspaces: [],
      activeWorkspaceId: null,
      members: [],
      projects: [],
      activeProject: null,
      columns: [],
      selectedTaskId: null,
      commentsByTask: {},
      filters: { ...defaultFilters },
    }),
}));
