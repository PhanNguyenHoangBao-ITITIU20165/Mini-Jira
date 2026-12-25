import { useState, type FormEvent } from "react";
import {
  ChevronDown,
  FolderKanban,
  Layers,
  LogOut,
  Moon,
  Plus,
  Sun,
  X,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { useAuthStore } from "@/stores/useAuthStore";
import { useBoardStore } from "@/stores/useBoardStore";
import { useThemeStore } from "@/stores/useThemeStore";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const workspaces = useBoardStore((s) => s.workspaces);
  const activeWorkspaceId = useBoardStore((s) => s.activeWorkspaceId);
  const projects = useBoardStore((s) => s.projects);
  const activeProject = useBoardStore((s) => s.activeProject);
  const selectWorkspace = useBoardStore((s) => s.selectWorkspace);
  const loadBoard = useBoardStore((s) => s.loadBoard);
  const createProject = useBoardStore((s) => s.createProject);
  const getActiveRole = useBoardStore((s) => s.getActiveRole);
  const resetAll = useBoardStore((s) => s.resetAll);

  const [showCreateProject, setShowCreateProject] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectKey, setProjectKey] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const role = getActiveRole();
  const canCreateProject = role === "ADMIN" || role === "MEMBER";

  const handleLogout = async () => {
    resetAll();
    await logout();
  };

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!projectName.trim() || !projectKey.trim()) return;
    setIsCreating(true);
    await createProject({
      key: projectKey.trim().toUpperCase(),
      name: projectName.trim(),
      description: projectDesc.trim() || undefined,
    });
    setIsCreating(false);
    setProjectName("");
    setProjectKey("");
    setProjectDesc("");
    setShowCreateProject(false);
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 shrink-0 flex flex-col border-r border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#111216] transition-transform duration-200 ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800/80">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-indigo-500 flex items-center justify-center text-white shadow-sm">
              <Layers className="h-4 w-4" />
            </div>
            <span className="font-semibold text-sm tracking-tight text-zinc-900 dark:text-zinc-100">
              Mini-Jira
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1 text-zinc-400 hover:text-zinc-200"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Workspace Switcher */}
        <div className="p-3 border-b border-zinc-200 dark:border-zinc-800/80">
          <label className="block text-[10px] font-medium uppercase tracking-wider text-zinc-500 mb-1.5 px-1">
            Workspace
          </label>
          <div className="relative">
            <select
              value={activeWorkspaceId ?? ""}
              onChange={(e) => void selectWorkspace(e.target.value)}
              className="w-full appearance-none rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 px-3 py-2 pr-8 text-sm font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name} ({ws.role})
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none h-4 w-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Projects List */}
        <div className="flex-1 overflow-y-auto p-3">
          <div className="flex items-center justify-between px-1 mb-2">
            <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Projects
            </span>
            {canCreateProject && (
              <button
                type="button"
                onClick={() => setShowCreateProject(true)}
                className="p-1 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                title="Create new project"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <nav className="space-y-0.5">
            {projects.length === 0 ? (
              <p className="text-xs text-zinc-500 px-2 py-3">
                No projects yet. Create one to start tracking tasks.
              </p>
            ) : (
              projects.map((project) => {
                const isActive = activeProject?.id === project.id;
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => {
                      void loadBoard(project.id);
                      onClose();
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-colors ${
                      isActive
                        ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-medium"
                        : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100"
                    }`}
                  >
                    <FolderKanban className="h-4 w-4 shrink-0" />
                    <span className="truncate flex-1 text-left">{project.name}</span>
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
                      {project.key}
                    </span>
                  </button>
                );
              })
            )}
          </nav>

          {canCreateProject && (
            <button
              type="button"
              onClick={() => setShowCreateProject(true)}
              className="mt-3 w-full flex items-center gap-2 px-2.5 py-2 rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700/80 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 hover:border-indigo-500/50 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              New project
            </button>
          )}
        </div>

        {/* Bottom User & Theme Bar */}
        <div className="p-3 border-t border-zinc-200 dark:border-zinc-800/80 space-y-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors"
          >
            <span className="flex items-center gap-2">
              {theme === "dark" ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              {theme === "dark" ? "Dark Mode" : "Light Mode"}
            </span>
            <span className="text-[10px] uppercase tracking-wide opacity-70">Switch</span>
          </button>

          {user && (
            <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800/80">
              <Avatar name={user.name} src={user.avatarUrl} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium truncate text-zinc-900 dark:text-zinc-100">
                  {user.name}
                </p>
                <p className="text-[10px] text-zinc-500 truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="p-1.5 rounded-md text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Create Project Modal */}
      {showCreateProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#15171c] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Create new project
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateProject(false)}
                className="p-1 text-zinc-400 hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateProject(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  required
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. Mobile Redesign"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Key (2-10 uppercase letters/numbers)
                </label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  value={projectKey}
                  onChange={(e) => setProjectKey(e.target.value.toUpperCase())}
                  placeholder="e.g. MOB"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Description (optional)
                </label>
                <textarea
                  rows={2}
                  value={projectDesc}
                  onChange={(e) => setProjectDesc(e.target.value)}
                  placeholder="Brief scope of this board..."
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateProject(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-indigo-500 hover:bg-indigo-600 disabled:opacity-60 text-white transition-colors"
                >
                  {isCreating ? "Creating..." : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
