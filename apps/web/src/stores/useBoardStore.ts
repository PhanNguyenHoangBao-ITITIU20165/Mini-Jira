import { create } from "zustand";
import type { Column, Project } from "@/types";

interface BoardState {
  activeProject: Project | null;
  columns: Column[];
  setBoard: (project: Project, columns: Column[]) => void;
  resetBoard: () => void;
}

export const useBoardStore = create<BoardState>((set) => ({
  activeProject: null,
  columns: [],
  setBoard: (activeProject, columns) => set({ activeProject, columns }),
  resetBoard: () => set({ activeProject: null, columns: [] }),
}));
