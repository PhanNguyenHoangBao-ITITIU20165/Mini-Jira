import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { useAuthStore } from "@/stores/useAuthStore";
import { useBoardStore } from "@/stores/useBoardStore";
import type { Comment, SocketConnectionStatus, Task } from "@/types";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? "http://localhost:4000";

export const SOCKET_EVENTS = {
  JOIN_PROJECT: "join:project",
  LEAVE_PROJECT: "leave:project",
  TASK_CREATED: "task:created",
  TASK_UPDATED: "task:updated",
  TASK_MOVED: "task:moved",
  TASK_DELETED: "task:deleted",
  COMMENT_ADDED: "comment:added",
} as const;

export const useSocket = (projectId: string | null | undefined): SocketConnectionStatus => {
  const accessToken = useAuthStore((s) => s.accessToken);
  const userId = useAuthStore((s) => s.user?.id);
  const [status, setStatus] = useState<SocketConnectionStatus>("offline");

  useEffect(() => {
    if (!accessToken || !projectId) {
      setStatus("offline");
      return;
    }

    setStatus("reconnecting");

    const socket: Socket = io(SOCKET_URL, {
      auth: { token: accessToken },
      withCredentials: true,
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    const handleConnect = () => {
      setStatus("live");
      socket.emit(SOCKET_EVENTS.JOIN_PROJECT, projectId);
    };

    const handleDisconnect = () => {
      setStatus("reconnecting");
    };

    const handleConnectError = () => {
      setStatus("reconnecting");
    };

    const handleTaskCreated = (payload: { projectId: string; task: Task; actorId?: string }) => {
      if (payload.projectId !== projectId) return;
      useBoardStore.getState().applySocketTaskCreated(payload.task);
    };

    const handleTaskUpdated = (payload: { projectId: string; task: Task; actorId?: string }) => {
      if (payload.projectId !== projectId) return;
      useBoardStore.getState().applySocketTaskUpdated(payload.task);
    };

    const handleTaskMoved = (payload: {
      projectId: string;
      taskId: string;
      fromColumnId: string;
      toColumnId: string;
      position: number;
      actorId?: string;
    }) => {
      if (payload.projectId !== projectId) return;
      // Store handler also deduplicates exact matching state so no flicker happens
      if (payload.actorId && payload.actorId === userId) {
        useBoardStore.getState().applySocketTaskMoved(payload);
        return;
      }
      useBoardStore.getState().applySocketTaskMoved(payload);
    };

    const handleTaskDeleted = (payload: { projectId: string; taskId: string }) => {
      if (payload.projectId !== projectId) return;
      useBoardStore.getState().applySocketTaskDeleted(payload.taskId);
    };

    const handleCommentAdded = (payload: {
      projectId: string;
      taskId: string;
      comment: Comment;
    }) => {
      if (payload.projectId !== projectId) return;
      useBoardStore.getState().applySocketCommentAdded(payload.taskId, payload.comment);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.io.on("reconnect_attempt", handleDisconnect);
    socket.on(SOCKET_EVENTS.TASK_CREATED, handleTaskCreated);
    socket.on(SOCKET_EVENTS.TASK_UPDATED, handleTaskUpdated);
    socket.on(SOCKET_EVENTS.TASK_MOVED, handleTaskMoved);
    socket.on(SOCKET_EVENTS.TASK_DELETED, handleTaskDeleted);
    socket.on(SOCKET_EVENTS.COMMENT_ADDED, handleCommentAdded);

    return () => {
      if (socket.connected) {
        socket.emit(SOCKET_EVENTS.LEAVE_PROJECT, projectId);
      }
      socket.removeAllListeners();
      socket.io.removeAllListeners();
      socket.disconnect();
      setStatus("offline");
    };
  }, [accessToken, projectId, userId]);

  return status;
};
