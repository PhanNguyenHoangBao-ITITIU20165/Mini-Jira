import type { Task } from "@/types";

export const POSITION_STEP = 1000;

/**
 * Compute fractional float position for a task dropped at `targetIndex`
 * inside `destinationTasks` (which excludes the dragged task itself).
 */
export const computeDropPosition = (
  destinationTasks: Pick<Task, "position">[],
  targetIndex: number,
): number => {
  if (destinationTasks.length === 0) {
    return POSITION_STEP;
  }

  const clampedIndex = Math.max(0, Math.min(targetIndex, destinationTasks.length));

  // Dropped at the start of the column
  if (clampedIndex === 0) {
    return destinationTasks[0].position / 2;
  }

  // Dropped at the end of the column
  if (clampedIndex >= destinationTasks.length) {
    return destinationTasks[destinationTasks.length - 1].position + POSITION_STEP;
  }

  // Dropped between two existing tasks
  const prev = destinationTasks[clampedIndex - 1].position;
  const next = destinationTasks[clampedIndex].position;
  return (prev + next) / 2;
};

export const formatShortTaskKey = (projectKey: string, taskId: string): string => {
  const suffix = taskId.slice(-4).toUpperCase();
  return `${projectKey}-${suffix}`;
};

export const formatDueDate = (iso: string | null): { label: string; isOverdue: boolean } | null => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const isOverdue = date.getTime() < todayStart;

  const label = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

  return { label, isOverdue };
};
