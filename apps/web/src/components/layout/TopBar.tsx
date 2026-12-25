import { Menu, Plus, Search, X } from "lucide-react";
import { useBoardStore } from "@/stores/useBoardStore";
import type { Priority, SocketConnectionStatus } from "@/types";

interface TopBarProps {
  socketStatus: SocketConnectionStatus;
  onOpenSidebar: () => void;
  onOpenNewTask: () => void;
}

const SOCKET_BADGE: Record<
  SocketConnectionStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  live: {
    label: "Live",
    dotClass: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]",
    textClass: "text-emerald-600 dark:text-emerald-400",
  },
  reconnecting: {
    label: "Reconnecting",
    dotClass: "bg-amber-400 animate-pulse",
    textClass: "text-amber-600 dark:text-amber-400",
  },
  offline: {
    label: "Offline",
    dotClass: "bg-zinc-400",
    textClass: "text-zinc-500 dark:text-zinc-400",
  },
};

export function TopBar({ socketStatus, onOpenSidebar, onOpenNewTask }: TopBarProps) {
  const activeProject = useBoardStore((s) => s.activeProject);
  const members = useBoardStore((s) => s.members);
  const filters = useBoardStore((s) => s.filters);
  const setFilters = useBoardStore((s) => s.setFilters);
  const resetFilters = useBoardStore((s) => s.resetFilters);
  const getActiveRole = useBoardStore((s) => s.getActiveRole);

  const role = getActiveRole();
  const canEdit = role === "ADMIN" || role === "MEMBER";
  const hasFilters =
    filters.q.trim() !== "" || filters.priority !== "ALL" || filters.assigneeId !== "ALL";

  const badge = SOCKET_BADGE[socketStatus];

  return (
    <header className="min-h-14 border-b border-zinc-200 dark:border-zinc-800/80 bg-white/80 dark:bg-[#111216]/80 backdrop-blur px-4 py-2 flex flex-wrap items-center justify-between gap-3">
      {/* Left: Menu + Project Title + Socket status */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="lg:hidden p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="text-sm sm:text-base font-semibold tracking-tight truncate text-zinc-900 dark:text-zinc-100">
            {activeProject?.name ?? "Select a Project"}
          </h1>
          {activeProject && (
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
              {activeProject.key}
            </span>
          )}
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 px-2.5 py-0.5 text-[11px] font-medium ${badge.textClass}`}
          title="Real-time WebSocket status"
        >
          <span className={`h-1.5 w-1.5 rounded-full ${badge.dotClass}`} />
          {badge.label}
        </span>
      </div>

      {/* Right: Search, Filters, New Task */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.q}
            onChange={(e) => setFilters({ q: e.target.value })}
            placeholder="Search tasks..."
            className="w-40 sm:w-52 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 pl-8 pr-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        </div>

        <select
          value={filters.priority}
          onChange={(e) => setFilters({ priority: e.target.value as Priority | "ALL" })}
          className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 px-2.5 py-1.5 text-xs text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
        >
          <option value="ALL">All Priorities</option>
          <option value="URGENT">Urgent</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>

        <select
          value={filters.assigneeId}
          onChange={(e) => setFilters({ assigneeId: e.target.value })}
          className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 px-2.5 py-1.5 text-xs text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
        >
          <option value="ALL">All Assignees</option>
          <option value="UNASSIGNED">Unassigned</option>
          {members.map((m) => (
            <option key={m.user.id} value={m.user.id}>
              {m.user.name}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            title="Clear filters"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        )}

        {activeProject && canEdit && (
          <button
            type="button"
            onClick={onOpenNewTask}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            New Task
          </button>
        )}
      </div>
    </header>
  );
}
