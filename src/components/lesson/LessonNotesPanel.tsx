"use client";

import { useState } from "react";
import { marked } from "marked";
import { Eye, Pencil, Trash2, RotateCcw } from "lucide-react";

import { useLessonNotes } from "@/hooks/useLessonNotes";
import { formatRelativeTime } from "@/lib/activityDisplay";

interface LessonNotesPanelProps {
  lessonId: string;
  initialContent: string;
  initialUpdatedAt: Date | null;
}

/** Real per-lesson notes panel — Create/Read/Update via debounced autosave, Delete with confirm, Markdown preview. One note per lesson, same as the Note model's unique([userId, lessonId]) constraint. */
export default function LessonNotesPanel({ lessonId, initialContent, initialUpdatedAt }: LessonNotesPanelProps) {
  const { content, setContent, status, error, lastSavedAt, retry, remove } = useLessonNotes({
    lessonId,
    initialContent,
    initialUpdatedAt,
  });
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    const ok = await remove();
    setIsDeleting(false);
    if (ok) {
      setConfirmingDelete(false);
      setMode("edit");
    }
  };

  return (
    <div className="rounded-2xl glass-panel inner-glow border border-primary/20 overflow-hidden">
      <div className="bg-primary/5 p-4 flex items-center justify-between gap-3 border-b border-white/5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <span className="material-symbols-outlined">edit_note</span>
          </div>
          <div className="min-w-0">
            <h4 className="font-label-md text-white">Notes</h4>
            <p className="text-[10px] text-on-surface-variant uppercase font-bold tracking-widest truncate">
              {status === "saving" && "Saving…"}
              {status === "saved" && lastSavedAt && `Last edited ${formatRelativeTime(lastSavedAt)}`}
              {status === "unsaved" && "Unsaved changes"}
              {status === "error" && "Couldn't save"}
              {status === "idle" && "No notes yet"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setMode(mode === "edit" ? "preview" : "edit")}
            disabled={!content.trim()}
            aria-label={mode === "edit" ? "Preview markdown" : "Edit note"}
            title={mode === "edit" ? "Preview markdown" : "Edit note"}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-primary/10 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {mode === "edit" ? <Eye size={16} /> : <Pencil size={16} />}
          </button>
          {(content.trim() || lastSavedAt) && (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              aria-label="Delete note"
              title="Delete note"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-red-400 hover:bg-red-400/10 transition-all"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="p-4 space-y-3">
        {confirmingDelete ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <p className="text-body-md text-on-surface">Delete this note? This can&apos;t be undone.</p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-white/5 text-on-surface-variant text-label-md font-medium hover:bg-white/10 transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-red-500/90 text-white text-label-md font-bold hover:bg-red-500 transition-all disabled:opacity-50"
              >
                {isDeleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        ) : mode === "preview" ? (
          <div
            className="prose-note text-body-md text-on-surface-variant leading-relaxed min-h-[120px]"
            // Rendering the user's own note back to the user who wrote it, in their own session — same trust boundary as any other self-authored textarea.
            dangerouslySetInnerHTML={{ __html: marked.parse(content, { async: false }) }}
          />
        ) : (
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="No notes yet — start typing to create your first note for this lesson."
            rows={6}
            className="w-full bg-background border border-white/10 rounded-xl p-4 text-on-surface text-body-md leading-relaxed focus:border-primary/50 focus:ring-0 transition-all placeholder:text-outline-variant resize-y"
          />
        )}

        {!confirmingDelete && (
          <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
            <span>{content.length.toLocaleString()} characters</span>
            {status === "error" && (
              <button
                type="button"
                onClick={retry}
                className="flex items-center gap-1.5 text-red-400 hover:underline font-bold"
              >
                <RotateCcw size={12} />
                {error ?? "Retry"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
