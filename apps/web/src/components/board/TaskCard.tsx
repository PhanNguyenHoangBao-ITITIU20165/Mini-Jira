import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Calendar, MessageSquare } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { PriorityBadge } from "@/components/ui/PriorityBadge";
import type { Task } from "@/types";
import { formatDueDate, formatShortTaskKey } from "@/utils/position";

interface TaskCardProps {
  task: Task;
  projectKey: string;
  onSelect: (taskId: string) => void;
  isOverlay?: boolean;
}

export function TaskCard({ task, projectKey, onSelect, isOverlay = false }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: {
      type: "Task",
      task,
    },
    disabled: isOverlay,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const due = formatDueDate(task.dueDate);
  const commentCount = task._count?.comments ?? 0;

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={isOverlay ? undefined : style}
      {...(isOverlay ? {} : attributes)}
      {...(isOverlay ? {} : listeners)}
      onClick={() => {
        if (!isOverlay) onSelect(task.id);
      }}
      className={`group rounded-xl border p-3.5 select-none cursor-grab active:cursor-grabbing transition-all ${
        isOverlay
          ? "rotate-2 scale-[1.02] border-indigo-500/60 bg-white dark:bg-[#1b1d24] shadow-overlay"
          : isDragging
            ? "opacity-35 border-dashed border-indigo-500/50 bg-indigo-500/5"
            : "border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#16181d] hover:border-zinc-300 dark:hover:border-zinc-700 shadow-card"
      }`}
    >
      {/* Top row: key + priority */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-500">
          {formatShortTaskKey(projectKey, task.id)}
        </span>
        <PriorityBadge priority={task.priority} />
      </div>

      {/* Title */}
      <p className="text-sm font-medium leading-snug text-zinc-900 dark:text-zinc-100 line-clamp-2 mb-3">
        {task.title}
      </p>

      {/* Footer metadata */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/70">
        <div className="flex items-center gap-2.5 text-[11px] text-zinc-500 dark:text-zinc-400">
          {commentCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-3 w-3" />
              {commentCount}
            </span>
          )}
          {due && (
            <span
              className={`inline-flex items-center gap-1 ${
                due.isOverdue ? "text-rose-500 dark:text-rose-400 font-medium" : ""
              }`}
            >
              <Calendar className="h-3 w-3" />
              {due.label}
            </span>
          )}
        </div>

        {task.assignee ? (
          <Avatar name={task.assignee.name} src={task.assignee.avatarUrl} size="xs" />
        ) : (
          <span className="h-5 w-5 rounded-full border border-dashed border-zinc-300 dark:border-zinc-700" />
        )}
      </div>
    </div>
  );
}
