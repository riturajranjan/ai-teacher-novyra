"use client";

import { useState, useTransition } from "react";
import { X, Plus, Trash2, MessageCircle, Loader2 } from "lucide-react";

import { formatRelativeTime } from "@/lib/activityDisplay";
import { deleteChatSession } from "@/app/actions/chat";
import type { ClassroomHistoryItem } from "./ClassroomPage";

interface ConversationSidebarProps {
  open: boolean;
  onClose: () => void;
  history: ClassroomHistoryItem[];
  activeChatSessionId: string | null;
  /** True while a session is being created/switched elsewhere on the page — disables New Chat/row clicks here so a fast double-click can't fire two createChatSession calls. */
  isBusy: boolean;
  /** True while the parent is re-fetching a fresh history list (triggered by the same click that opened this sidebar). */
  isLoading: boolean;
  loadError: string | null;
  onSelect: (item: ClassroomHistoryItem) => void;
  onDelete: (chatSessionId: string) => void;
  onNewChat: () => void;
}

/**
 * Real conversation history — one row per ChatSession (one per lesson the
 * user has ever chatted about). The list the page loads with comes from the
 * server component (cheap, needed for the header badge before the sidebar
 * is ever opened); the click that opens this sidebar (see ClassroomPage's
 * handleOpenHistory) lazily re-fetches via the same getChatSessions server
 * action for a fresh read, rather than trusting client state that may have
 * drifted — `isLoading`/`loadError` just reflect that in-flight request.
 * Mutated only through the existing app/actions/chat.ts server actions — no
 * new DAL, no new backend.
 */
export default function ConversationSidebar({
  open,
  onClose,
  history,
  activeChatSessionId,
  isBusy,
  isLoading,
  loadError,
  onSelect,
  onDelete,
  onNewChat,
}: ConversationSidebarProps) {
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!open) return null;

  const handleDelete = (chatSessionId: string) => {
    setDeleteError(null);
    setPendingDeleteId(chatSessionId);
    startTransition(async () => {
      const result = await deleteChatSession({ sessionId: chatSessionId });
      setPendingDeleteId(null);
      if (result && "error" in result) {
        setDeleteError(result.error);
        return;
      }
      onDelete(chatSessionId);
    });
  };

  return (
    <div className="fixed inset-0 z-[70] flex">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <aside className="relative ml-auto h-full w-full max-w-sm bg-surface-container border-l border-white/10 flex flex-col shadow-2xl animate-in slide-in-from-right duration-300">
        <div className="flex items-center justify-between p-5 border-b border-white/5 shrink-0">
          <div className="flex items-center gap-2">
            <h3 className="text-label-md font-bold text-on-surface">Conversations</h3>
            {isLoading && <Loader2 size={14} className="animate-spin text-on-surface-variant" />}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close conversation history"
            className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-white/5 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 shrink-0">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-primary text-on-primary font-bold text-label-md hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus size={18} />
            New Chat
          </button>
        </div>

        {(deleteError || loadError) && (
          <p className="mx-4 mb-2 text-red-400 text-xs" role="alert">
            {deleteError ?? loadError}
          </p>
        )}

        <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
          {history.length === 0 ? (
            <p className="text-on-surface-variant text-body-md text-center py-10 px-4">
              {isLoading
                ? "Loading your conversations…"
                : "No conversations yet — start chatting from any lesson to see it here."}
            </p>
          ) : (
            history.map((item) => {
              const isActive = item.chatSessionId === activeChatSessionId;
              const isDeleting = isPending && pendingDeleteId === item.chatSessionId;

              return (
                <div
                  key={item.chatSessionId}
                  className={`group flex items-start gap-3 rounded-2xl p-3 transition-colors ${
                    isBusy ? "opacity-50 pointer-events-none" : "cursor-pointer"
                  } ${isActive ? "bg-primary/10 border border-primary/30" : "hover:bg-white/5 border border-transparent"}`}
                  onClick={() => {
                    if (isBusy) return;
                    onSelect(item);
                    onClose();
                  }}
                >
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 text-primary">
                    <MessageCircle size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-label-md font-medium text-on-surface truncate">{item.lessonTitle}</p>
                    <p className="text-[11px] text-on-surface-variant truncate">
                      {item.subjectTitle} • {item.chapterTitle}
                    </p>
                    <p className="text-[10px] text-on-surface-variant/70 mt-0.5">
                      {formatRelativeTime(new Date(item.updatedAt))}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isDeleting || isBusy}
                    onClick={(event) => {
                      event.stopPropagation();
                      handleDelete(item.chatSessionId);
                    }}
                    aria-label={`Delete conversation about ${item.lessonTitle}`}
                    className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-red-400 hover:bg-red-400/10 transition-all disabled:opacity-50"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
