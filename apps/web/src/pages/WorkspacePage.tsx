import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { CreateTaskModal } from "@/components/board/CreateTaskModal";
import { KanbanBoard } from "@/components/board/KanbanBoard";
import { TaskDetailPanel } from "@/components/board/TaskDetailPanel";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { useSocket } from "@/hooks/useSocket";
import { useBoardStore } from "@/stores/useBoardStore";

export function WorkspacePage() {
  const activeProject = useBoardStore((s) => s.activeProject);
  const isLoadingWorkspaces = useBoardStore((s) => s.isLoadingWorkspaces);
  const loadWorkspaces = useBoardStore((s) => s.loadWorkspaces);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [defaultColumnId, setDefaultColumnId] = useState<string | undefined>(undefined);

  const socketStatus = useSocket(activeProject?.id);

  useEffect(() => {
    void loadWorkspaces();
  }, [loadWorkspaces]);

  const handleOpenNewTask = (columnId?: string) => {
    setDefaultColumnId(columnId);
    setCreateTaskOpen(true);
  };

  if (isLoadingWorkspaces && !activeProject) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-[#0d0e11]">
        <div className="flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
          Loading workspace...
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-zinc-50 dark:bg-[#0d0e11]">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <TopBar
          socketStatus={socketStatus}
          onOpenSidebar={() => setSidebarOpen(true)}
          onOpenNewTask={() => handleOpenNewTask()}
        />

        <KanbanBoard onQuickAdd={(columnId) => handleOpenNewTask(columnId)} />
      </div>

      <TaskDetailPanel />

      <CreateTaskModal
        isOpen={createTaskOpen}
        defaultColumnId={defaultColumnId}
        onClose={() => setCreateTaskOpen(false)}
      />
    </div>
  );
}
