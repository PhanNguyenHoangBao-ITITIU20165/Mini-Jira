import type { Server as HttpServer } from "http";
import { Server as SocketServer } from "socket.io";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { verifyAccessToken } from "../utils/jwt";
import { getProjectRoom, SOCKET_EVENTS } from "./events";

let ioInstance: SocketServer | null = null;

export const initSocket = (httpServer: HttpServer): SocketServer => {
  const io = new SocketServer(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      credentials: true,
    },
  });

  // Optional/strict handshake auth via socket.handshake.auth.token or Authorization header
  io.use((socket, next) => {
    const authHeader = socket.handshake.headers.authorization;
    const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : undefined;
    const token = (socket.handshake.auth?.token as string | undefined) ?? bearer;

    if (!token) {
      return next(new Error("UNAUTHORIZED"));
    }

    try {
      const payload = verifyAccessToken(token);
      socket.data.user = {
        id: payload.sub,
        email: payload.email,
        name: payload.name,
      };
      return next();
    } catch {
      return next(new Error("TOKEN_EXPIRED"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.user?.id as string | undefined;

    socket.on(SOCKET_EVENTS.JOIN_PROJECT, async (payload: string | { projectId?: string }) => {
      const projectId = typeof payload === "string" ? payload : payload?.projectId;
      if (!userId || !projectId) return;

      try {
        const project = await prisma.project.findFirst({
          where: {
            id: projectId,
            workspace: {
              members: {
                some: { userId },
              },
            },
          },
          select: { id: true },
        });

        if (!project) {
          socket.emit("error", { message: "Cannot join project room" });
          return;
        }

        await socket.join(getProjectRoom(projectId));
      } catch (err) {
        console.error("Failed to join project room:", err);
      }
    });

    socket.on(SOCKET_EVENTS.LEAVE_PROJECT, async (payload: string | { projectId?: string }) => {
      const projectId = typeof payload === "string" ? payload : payload?.projectId;
      if (!projectId) return;
      await socket.leave(getProjectRoom(projectId));
    });
  });

  ioInstance = io;
  return io;
};

export const getIO = (): SocketServer => {
  if (!ioInstance) {
    throw new Error("Socket.io has not been initialized yet");
  }
  return ioInstance;
};

export const emitToProject = (projectId: string, event: string, payload: unknown): void => {
  if (!ioInstance) return;
  ioInstance.to(getProjectRoom(projectId)).emit(event, payload);
};
