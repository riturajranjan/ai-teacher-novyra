"use client";

import { History, MessageSquarePlus } from "lucide-react";

import type { ClassroomSharedProps } from "./ClassroomPage";
import Hero from "./Hero";
import LearningModes from "./LearningModes";
import ChatLearning from "./ChatLearning";
import BottomActions from "./BottomActions";
import MobileMenu from "../layout/MobileMenu";
import { MobileHeader } from "../dashboard/mobile";

export default function MobileClassroom({
  hasLesson,
  lessonTitle,
  lessonHref,
  messages,
  isStreaming,
  error,
  onSend,
  onRegenerate,
  onStop,
  onOpenHistory,
  onNewChat,
  historyCount,
  suggestions,
  onSelectSuggestion,
}: ClassroomSharedProps) {
  return (
    <>
      <MobileHeader />
      <main className="lg:hidden px-margin-mobile pt-20 pb-72 space-y-6">
        {/* Conversation controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onNewChat}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-[11px] font-bold uppercase tracking-wider"
          >
            <MessageSquarePlus size={13} />
            New Chat
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="relative flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-on-surface-variant text-[11px] font-bold uppercase tracking-wider"
          >
            <History size={13} />
            History
            {historyCount > 0 && (
              <span className="ml-1 text-[9px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full">
                {historyCount}
              </span>
            )}
          </button>
        </div>

        {/* Hero */}

        <Hero />

        <div className="space-y-stack-lg">
          <LearningModes />
        </div>

        <ChatLearning
          hasLesson={hasLesson}
          lessonTitle={lessonTitle}
          messages={messages}
          isStreaming={isStreaming}
          error={error}
          onRegenerate={onRegenerate}
          suggestions={suggestions}
          onSelectSuggestion={onSelectSuggestion}
        />
      </main>

      <BottomActions
        hasLesson={hasLesson}
        isStreaming={isStreaming}
        lessonTitle={lessonTitle}
        lessonHref={lessonHref}
        onSend={onSend}
        onStop={onStop}
      />
      <MobileMenu />
    </>
  );
}
