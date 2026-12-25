import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? "http://localhost:4000";

export const SOCKET_EVENTS = {
  PROJECT_JOIN: "project:join",
  PROJECT_LEAVE: "project:leave",
  TASK_CREATED: "task:created",
  TASK_MOVED: "task:moved",
  TASK_UPDATED: "task:updated",
  COMMENT_ADDED: "comment:added",
} as const;

interface UseSocketOptions {
  projectId?: string | null;
  enabled?: boolean;
}

export const useSocket = ({ projectId, enabled = true }: UseSocketOptions = {}) => {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    const socket = io(SOCKET_URL, {
      withCredentials: true,
      autoConnect: true,
      reconnectionAttempts: 5,
    });

    socketRef.current = socket;

    const handleConnect = () => {
      setIsConnected(true);
      if (projectId) {
        socket.emit(SOCKET_EVENTS.PROJECT_JOIN, { projectId });
      }
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    return () => {
      if (projectId && socket.connected) {
        socket.emit(SOCKET_EVENTS.PROJECT_LEAVE, { projectId });
      }
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [enabled, projectId]);

  return {
    socket: socketRef.current,
    isConnected,
  };
};
