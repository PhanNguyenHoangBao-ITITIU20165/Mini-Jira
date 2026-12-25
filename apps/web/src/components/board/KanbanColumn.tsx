import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { TaskCard } from "@/components/board/TaskCard";
import type { Column, Task } from "@/types";

interface KanbanColumnProps {
  column: Column;
  tasks: Task[];
  projectKey: string;
  canEdit: boolean;
  onSelectTask: (taskId: string) => void;
  onQuickAdd: (columnId: string) => void;
}

const COLUMN_DOT_COLOR: Record<string, string> = {
  "To Do": "bg-zinc-400",
  "In Progress": "bg-amber-400",
  Done: "bg-emerald-400",
};

export function KanbanColumn({
  column,
  tasks,
  projectKey,
  canEdit,
  onSelectTask,
  onQuickAdd,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: {
      type: "Column",
      column,
    },
  });

  const dotColor = COLUMN_DOT_COLOR[column.title] ?? "bg-indigo-400";

  return (
    <div
      className={`w-[300px] sm:w-[320px] shrink-0 flex flex-col max-h-full rounded-xl border transition-colors ${
        isOver
          ? "border-indigo-500/60 bg-indigo-500/[0.04]"
          : "border-zinc-200/80 dark:border-zinc-800/70 bg-zinc-100/70 dark:bg-[#111216]/70"
      }`}
    >
      {/* Header */}
      <div className="px-3.5 py-3 flex items-center justify-between border-b border-zinc-200/60 dark:border-zinc-800/60">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`h-2 w-2 rounded-full shrink-0 ${dotColor}`} />
          <h2 className="text-xs font-semibold tracking-wide text-zinc-800 dark:text-zinc-200 truncate">
            {column.title}
          </h2>
          <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
            {tasks.length}
          </span>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => onQuickAdd(column.id)}
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
            title={`Add task to ${column.title}`}
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Droppable Task List */}
      <div
        ref={setNodeRef}
        className="flex-1 overflow-y-auto p-2.5 space-y-2.5 min-h-[120px]"
      >
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              projectKey={projectKey}
              onSelect={onSelectTask}
            />
          ))}
        </SortableContext>

        {tasks.length === 0 && (
          <div className="h-20 rounded-lg border border-dashed border-zinc-300/70 dark:border-zinc-800 flex items-center justify-center text-[11px] text-zinc-400">
            Drop tasks here
          </div>
        )}
      </div>

      {/* Footer Quick Add */}
      {canEdit && (
        <div className="p-2 border-t border-zinc-200/60 dark:border-zinc-800/60">
          <button
            type="button"
            onClick={() => onQuickAdd(column.id)}
            className="w-full flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Add task
          </button>
        </div>
      )}
    </div>
  );
}
