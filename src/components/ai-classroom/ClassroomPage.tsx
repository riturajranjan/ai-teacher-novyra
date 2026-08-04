"use client";

import { useState, useTransition } from "react";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { useAITeacherChat, type ChatMessageView } from "@/hooks/useAITeacherChat";
import { createChatSession, getChatHistory, getChatSessions } from "@/app/actions/chat";

import DesktopClassroom from "./DesktopClassroom";
import MobileClassroom from "./MobileClassroom";
import ConversationSidebar from "./ConversationSidebar";

export interface ActiveClassroomContext {
  subjectId: number;
  chapterId: string;
  lessonId: string;
  chatSessionId: string;
  subjectTitle: string;
  chapterTitle: string;
  lessonTitle: string;
  initialMessages: ChatMessageView[];
}

export interface ClassroomHistoryItem {
  chatSessionId: string;
  updatedAt: string;
  subjectId: number;
  subjectTitle: string;
  chapterId: string;
  chapterTitle: string;
  lessonId: string;
  lessonTitle: string;
}

export interface ClassroomSuggestion {
  subjectId: number;
  subjectTitle: string;
  chapterId: string;
  chapterTitle: string;
  lessonId: string;
  lessonTitle: string;
}

interface ClassroomPageProps {
  initialContext: ActiveClassroomContext | null;
  initialHistory: ClassroomHistoryItem[];
  suggestions: ClassroomSuggestion[];
}

/** Passed identically to both MobileClassroom and DesktopClassroom — one real chat state, two responsive renderings of it. */
export interface ClassroomSharedProps {
  hasLesson: boolean;
  lessonTitle: string | null;
  lessonHref: string | null;
  messages: ChatMessageView[];
  isStreaming: boolean;
  error: string | null;
  onSend: (text: string) => void;
  onRegenerate: () => void;
  onStop: () => void;
  onOpenHistory: () => void;
  onNewChat: () => void;
  historyCount: number;
  suggestions: ClassroomSuggestion[];
  onSelectSuggestion: (target: ClassroomSuggestion) => void;
}

function toMessageView(message: { id: string; role: "USER" | "ASSISTANT"; content: string }): ChatMessageView {
  return { id: message.id, role: message.role === "USER" ? "user" : "assistant", content: message.content };
}

function toHistoryItem(session: Awaited<ReturnType<typeof getChatSessions>>[number]): ClassroomHistoryItem {
  return {
    chatSessionId: session.id,
    updatedAt: session.updatedAt.toISOString(),
    subjectId: session.lesson.chapter.subject.id,
    subjectTitle: session.lesson.chapter.subject.title,
    chapterId: session.lesson.chapter.id,
    chapterTitle: session.lesson.chapter.title,
    lessonId: session.lesson.id,
    lessonTitle: session.lesson.title,
  };
}

/**
 * Owns session state for the standalone AI Classroom: which lesson's
 * conversation is active, the real history list, and the sidebar toggle.
 * Deliberately does not duplicate any AI logic — createChatSession and
 * getChatHistory are the exact same server actions app/actions/chat.ts
 * already exports (createChatSession is get-or-create, so switching to an
 * existing history item and opening a brand-new suggestion both go through
 * the same call).
 */
export default function ClassroomPage({ initialContext, initialHistory, suggestions }: ClassroomPageProps) {
  const [context, setContext] = useState<ActiveClassroomContext | null>(initialContext);
  const [history, setHistory] = useState<ClassroomHistoryItem[]>(initialHistory);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyLoadError, setHistoryLoadError] = useState<string | null>(null);
  const [switchError, setSwitchError] = useState<string | null>(null);
  const [isSwitching, startTransition] = useTransition();

  /**
   * Real click-triggered refresh, not an effect reacting to `open` — a
   * user-event handler is the correct place for this setState, and it
   * lazily re-fetches (rather than trusting client state that may have
   * drifted) only when the sidebar is actually opened.
   */
  const handleOpenHistory = () => {
    setHistoryOpen(true);
    setIsLoadingHistory(true);
    setHistoryLoadError(null);
    getChatSessions()
      .then((sessions) => setHistory(sessions.map(toHistoryItem)))
      .catch(() => setHistoryLoadError("Couldn't refresh your conversations."))
      .finally(() => setIsLoadingHistory(false));
  };

  const activateSession = (target: ClassroomSuggestion) => {
    setSwitchError(null);
    startTransition(async () => {
      const created = await createChatSession({
        subjectId: target.subjectId,
        chapterId: target.chapterId,
        lessonId: target.lessonId,
      });
      if (!created || "error" in created) {
        setSwitchError(created && "error" in created ? created.error : "Couldn't open this conversation.");
        return;
      }

      const historyResult = await getChatHistory({ sessionId: created.chatSessionId });
      const messages = "messages" in historyResult ? historyResult.messages.map(toMessageView) : [];

      setContext({ ...target, chatSessionId: created.chatSessionId, initialMessages: messages });
      setHistory((prev) => [
        { ...target, chatSessionId: created.chatSessionId, updatedAt: new Date().toISOString() },
        ...prev.filter((item) => item.chatSessionId !== created.chatSessionId),
      ]);
    });
  };

  const handleDeleteSession = (chatSessionId: string) => {
    setHistory((prev) => prev.filter((item) => item.chatSessionId !== chatSessionId));
    setContext((prev) => (prev?.chatSessionId === chatSessionId ? null : prev));
  };

  const handleNewChat = () => {
    setSwitchError(null);
    setContext(null);
  };

  return (
    <>
      <ConversationSidebar
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        history={history}
        activeChatSessionId={context?.chatSessionId ?? null}
        isBusy={isSwitching}
        isLoading={isLoadingHistory}
        loadError={historyLoadError}
        onSelect={activateSession}
        onDelete={handleDeleteSession}
        onNewChat={handleNewChat}
      />

      {/*
        Keyed on the active session so switching conversations (or going
        back to "no lesson selected") fully remounts useAITeacherChat rather
        than leaving the previous session's messages on screen — the hook
        only seeds its state from initialMessages once, at mount, by design
        (same as every other caller of this hook).
      */}
      <ClassroomChatSession
        key={context?.chatSessionId ?? "empty"}
        context={context}
        suggestions={suggestions}
        isSwitching={isSwitching}
        switchError={switchError}
        onSelectSuggestion={activateSession}
        onOpenHistory={handleOpenHistory}
        onNewChat={handleNewChat}
        historyCount={history.length}
      />
    </>
  );
}

interface ClassroomChatSessionProps {
  context: ActiveClassroomContext | null;
  suggestions: ClassroomSuggestion[];
  isSwitching: boolean;
  switchError: string | null;
  onSelectSuggestion: (target: ClassroomSuggestion) => void;
  onOpenHistory: () => void;
  onNewChat: () => void;
  historyCount: number;
}

function ClassroomChatSession({
  context,
  suggestions,
  isSwitching,
  switchError,
  onSelectSuggestion,
  onOpenHistory,
  onNewChat,
  historyCount,
}: ClassroomChatSessionProps) {
  const hasLesson = context !== null;
  const lessonHref = context
    ? `/subject/${context.subjectId}/chapter/${context.chapterId}/lesson/${context.lessonId}`
    : null;

  const { messages, isStreaming, error, sendMessage, regenerate, stop } = useAITeacherChat({
    subjectId: context?.subjectId ?? null,
    chapterId: context?.chapterId ?? null,
    lessonId: context?.lessonId ?? null,
    initialMessages: context?.initialMessages ?? [],
  });

  const sharedProps: ClassroomSharedProps = {
    hasLesson,
    lessonTitle: context?.lessonTitle ?? null,
    lessonHref,
    messages,
    isStreaming: isStreaming || isSwitching,
    error: switchError ?? error,
    onSend: sendMessage,
    onRegenerate: regenerate,
    onStop: stop,
    onOpenHistory,
    onNewChat,
    historyCount,
    suggestions: hasLesson ? [] : suggestions,
    onSelectSuggestion,
  };

  return (
    <>
      {/* Mobile */}
      <MobileClassroom {...sharedProps} />

      {/* Desktop */}
      <div className="hidden lg:block">
        <DashboardLayout>
          <DesktopClassroom {...sharedProps} />
        </DashboardLayout>
      </div>
    </>
  );
}
