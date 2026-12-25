import { create } from "zustand";
import { api } from "@/services/api";
import type { ApiSuccess, User } from "@/types";

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  setSession: (user: User, accessToken: string) => void;
  setAccessToken: (accessToken: string) => void;
  clearAuth: () => void;
  initializeAuth: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isInitializing: true,

  setSession: (user, accessToken) =>
    set({
      user,
      accessToken,
      isAuthenticated: true,
      isInitializing: false,
    }),

  setAccessToken: (accessToken) => set({ accessToken }),

  clearAuth: () =>
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isInitializing: false,
    }),

  initializeAuth: async () => {
    try {
      const res = await api.post<ApiSuccess<{ user: User; accessToken: string }>>("/auth/refresh");
      set({
        user: res.data.data.user,
        accessToken: res.data.data.accessToken,
        isAuthenticated: true,
        isInitializing: false,
      });
    } catch {
      set({
        user: null,
        accessToken: null,
        isAuthenticated: false,
        isInitializing: false,
      });
    }
  },

  login: async (email, password) => {
    const res = await api.post<ApiSuccess<{ user: User; accessToken: string }>>("/auth/login", {
      email,
      password,
    });
    set({
      user: res.data.data.user,
      accessToken: res.data.data.accessToken,
      isAuthenticated: true,
      isInitializing: false,
    });
  },

  register: async (name, email, password) => {
    const res = await api.post<ApiSuccess<{ user: User; accessToken: string }>>("/auth/register", {
      name,
      email,
      password,
    });
    set({
      user: res.data.data.user,
      accessToken: res.data.data.accessToken,
      isAuthenticated: true,
      isInitializing: false,
    });
  },

  logout: async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      set({
        user: null,
        accessToken: null,
        isAuthenticated: false,
        isInitializing: false,
      });
    }
  },
}));
