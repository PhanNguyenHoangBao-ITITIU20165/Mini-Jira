import { useEffect, useState, type FormEvent } from "react";
import { Loader2, MessageSquare, Send, Trash2, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { PriorityBadge } from "@/components/ui/PriorityBadge";
import { useBoardStore } from "@/stores/useBoardStore";
import type { Priority } from "@/types";
import { formatShortTaskKey } from "@/utils/position";

export function TaskDetailPanel() {
  const activeProject = useBoardStore((s) => s.activeProject);
  const columns = useBoardStore((s) => s.columns);
  const members = useBoardStore((s) => s.members);
  const selectedTaskId = useBoardStore((s) => s.selectedTaskId);
  const commentsByTask = useBoardStore((s) => s.commentsByTask);
  const isLoadingComments = useBoardStore((s) => s.isLoadingComments);
  const setSelectedTaskId = useBoardStore((s) => s.setSelectedTaskId);
  const updateTask = useBoardStore((s) => s.updateTask);
  const deleteTask = useBoardStore((s) => s.deleteTask);
  const addComment = useBoardStore((s) => s.addComment);
  const getTaskById = useBoardStore((s) => s.getTaskById);
  const getActiveRole = useBoardStore((s) => s.getActiveRole);

  const task = selectedTaskId ? getTaskById(selectedTaskId) : null;
  const role = getActiveRole();
  const canEdit = role === "ADMIN" || role === "MEMBER";

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [commentText, setCommentText] = useState("");
  const [isSendingComment, setIsSendingComment] = useState(false);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description ?? "");
    }
  }, [task?.id, task?.title, task?.description]);

  if (!task || !activeProject) return null;

  const comments = commentsByTask[task.id] ?? [];
  const columnTitle = columns.find((c) => c.id === task.columnId)?.title ?? "";
  const dueDateInput = task.dueDate ? task.dueDate.slice(0, 10) : "";

  const handleTitleBlur = () => {
    if (!canEdit) return;
    const trimmed = title.trim();
    if (trimmed && trimmed !== task.title) {
      void updateTask(task.id, { title: trimmed });
    } else {
      setTitle(task.title);
    }
  };

  const handleDescriptionBlur = () => {
    if (!canEdit) return;
    const next = description.trim() || null;
    if (next !== task.description) {
      void updateTask(task.id, { description: next });
    }
  };

  const handleDelete = async () => {
    if (!canEdit) return;
    const ok = await deleteTask(task.id);
    if (ok) {
      setSelectedTaskId(null);
    }
  };

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !canEdit) return;
    setIsSendingComment(true);
    const ok = await addComment(task.id, commentText.trim());
    setIsSendingComment(false);
    if (ok) {
      setCommentText("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="flex-1 bg-black/40 backdrop-blur-[1px]"
        onClick={() => setSelectedTaskId(null)}
      />

      {/* Slide-over panel */}
      <aside className="w-full max-w-lg bg-white dark:bg-[#13151a] border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col h-full">
        {/* Header */}
        <div className="h-14 px-5 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-mono text-zinc-500">
              {formatShortTaskKey(activeProject.key, task.id)}
            </span>
            <span className="text-zinc-300 dark:text-zinc-700">/</span>
            <span className="text-xs text-zinc-500">{columnTitle}</span>
            <PriorityBadge priority={task.priority} />
          </div>

          <div className="flex items-center gap-1">
            {canEdit && (
              <button
                type="button"
                onClick={() => void handleDelete()}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                title="Delete task"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedTaskId(null)}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              title="Close panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Title inline edit */}
          <div>
            <input
              type="text"
              value={title}
              readOnly={!canEdit}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleTitleBlur}
              className="w-full text-lg font-semibold bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 rounded-md px-1 -mx-1 py-0.5"
            />
          </div>

          {/* Properties grid */}
          <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Priority
              </label>
              <select
                value={task.priority}
                disabled={!canEdit}
                onChange={(e) =>
                  void updateTask(task.id, { priority: e.target.value as Priority })
                }
                className="w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#17191e] px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:opacity-60"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Assignee
              </label>
              <select
                value={task.assigneeId ?? ""}
                disabled={!canEdit}
                onChange={(e) =>
                  void updateTask(task.id, { assigneeId: e.target.value || null })
                }
                className="w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#17191e] px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:opacity-60"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user.id} value={m.user.id}>
                    {m.user.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Due date
              </label>
              <input
                type="date"
                value={dueDateInput}
                disabled={!canEdit}
                onChange={(e) =>
                  void updateTask(task.id, {
                    dueDate: e.target.value ? new Date(e.target.value).toISOString() : null,
                  })
                }
                className="w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#17191e] px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:opacity-60"
              />
            </div>
          </div>

          {/* Description inline edit */}
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1.5">
              Description
            </label>
            <textarea
              rows={4}
              value={description}
              readOnly={!canEdit}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={handleDescriptionBlur}
              placeholder={canEdit ? "Add a detailed description..." : "No description"}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-3 py-2 text-sm text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-none"
            />
          </div>

          {/* Comments Section */}
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="h-4 w-4 text-zinc-400" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Comments ({comments.length})
              </h3>
            </div>

            {isLoadingComments && comments.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-zinc-500 py-3">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading comments...
              </div>
            ) : comments.length === 0 ? (
              <p className="text-xs text-zinc-500 py-2">
                No comments yet. Start the conversation below.
              </p>
            ) : (
              <div className="space-y-3 mb-4">
                {comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="flex gap-2.5 p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200/70 dark:border-zinc-800/70"
                  >
                    <Avatar
                      name={comment.author.name}
                      src={comment.author.avatarUrl}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                          {comment.author.name}
                        </span>
                        <span className="text-[10px] text-zinc-500">
                          {new Date(comment.createdAt).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed">
                        {comment.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {canEdit && (
              <form onSubmit={(e) => void handleAddComment(e)} className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment..."
                  className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
                <button
                  type="submit"
                  disabled={isSendingComment || !commentText.trim()}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 px-3 py-2 text-xs font-medium text-white transition-colors"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
