import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { Loader2 } from "lucide-react";
import { KanbanColumn } from "@/components/board/KanbanColumn";
import { TaskCard } from "@/components/board/TaskCard";
import { useBoardStore } from "@/stores/useBoardStore";
import type { Task } from "@/types";
import { computeDropPosition } from "@/utils/position";

interface KanbanBoardProps {
  onQuickAdd: (columnId: string) => void;
}

export function KanbanBoard({ onQuickAdd }: KanbanBoardProps) {
  const activeProject = useBoardStore((s) => s.activeProject);
  const columns = useBoardStore((s) => s.columns);
  const filters = useBoardStore((s) => s.filters);
  const isLoadingBoard = useBoardStore((s) => s.isLoadingBoard);
  const setSelectedTaskId = useBoardStore((s) => s.setSelectedTaskId);
  const moveTaskOptimistic = useBoardStore((s) => s.moveTaskOptimistic);
  const getActiveRole = useBoardStore((s) => s.getActiveRole);

  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const role = getActiveRole();
  const canEdit = role === "ADMIN" || role === "MEMBER";

  // 5px activation constraint prevents clicks from triggering drag
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
  );

  const filteredColumns = useMemo(() => {
    const query = filters.q.trim().toLowerCase();

    return columns.map((col) => ({
      ...col,
      visibleTasks: col.tasks.filter((task) => {
        if (filters.priority !== "ALL" && task.priority !== filters.priority) {
          return false;
        }
        if (filters.assigneeId === "UNASSIGNED" && task.assigneeId !== null) {
          return false;
        }
        if (
          filters.assigneeId !== "ALL" &&
          filters.assigneeId !== "UNASSIGNED" &&
          task.assigneeId !== filters.assigneeId
        ) {
          return false;
        }
        if (query) {
          const matchTitle = task.title.toLowerCase().includes(query);
          const matchDesc = (task.description ?? "").toLowerCase().includes(query);
          if (!matchTitle && !matchDesc) return false;
        }
        return true;
      }),
    }));
  }, [columns, filters]);

  const handleDragStart = (event: DragStartEvent) => {
    const task = event.active.data.current?.task as Task | undefined;
    if (task) {
      setActiveTask(task);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over || !canEdit) return;

    const activeTaskId = String(active.id);
    const overId = String(over.id);
    if (activeTaskId === overId) return;

    const sourceColumn = columns.find((col) => col.tasks.some((t) => t.id === activeTaskId));
    if (!sourceColumn) return;

    // Determine target column: dropped onto a Column directly OR onto another Task card
    const targetColumn =
      columns.find((col) => col.id === overId) ??
      columns.find((col) => col.tasks.some((t) => t.id === overId));
    if (!targetColumn) return;

    // Compute fractional index on the destination column (excluding dragged task)
    const destinationTasks = targetColumn.tasks.filter((t) => t.id !== activeTaskId);

    let targetIndex = destinationTasks.length; // Default: end of column
    const overTaskIndex = destinationTasks.findIndex((t) => t.id === overId);

    if (overTaskIndex !== -1) {
      // If moving down inside the same column, place after hovered card
      const activeOriginalIndex = sourceColumn.tasks.findIndex((t) => t.id === activeTaskId);
      const overOriginalIndex = targetColumn.tasks.findIndex((t) => t.id === overId);

      if (sourceColumn.id === targetColumn.id && activeOriginalIndex < overOriginalIndex) {
        targetIndex = overTaskIndex + 1;
      } else {
        targetIndex = overTaskIndex;
      }
    }

    const newPosition = computeDropPosition(destinationTasks, targetIndex);
    void moveTaskOptimistic(activeTaskId, targetColumn.id, newPosition);
  };

  if (isLoadingBoard) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
          Loading board...
        </div>
      </div>
    );
  }

  if (!activeProject) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            No project selected
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            Select or create a project from the sidebar to view its Kanban board.
          </p>
        </div>
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveTask(null)}
    >
      <div className="flex-1 overflow-x-auto overflow-y-hidden p-4 sm:p-6">
        <div className="flex items-start gap-4 h-full min-w-max">
          {filteredColumns.map((column) => (
            <KanbanColumn
              key={column.id}
              column={column}
              tasks={column.visibleTasks}
              projectKey={activeProject.key}
              canEdit={canEdit}
              onSelectTask={setSelectedTaskId}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      </div>

      <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }}>
        {activeTask ? (
          <div className="w-[290px] sm:w-[300px]">
            <TaskCard
              task={activeTask}
              projectKey={activeProject.key}
              onSelect={() => {}}
              isOverlay
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
