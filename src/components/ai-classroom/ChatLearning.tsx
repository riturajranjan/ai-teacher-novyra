"use client";

import { useState } from "react";
import { RotateCcw, ArrowRight, Copy, Check } from "lucide-react";

import type { ChatMessageView } from "@/hooks/useAITeacherChat";
import type { ClassroomSuggestion } from "./ClassroomPage";

interface ChatLearningProps {
  hasLesson: boolean;
  lessonTitle: string | null;
  messages: ChatMessageView[];
  isStreaming: boolean;
  error: string | null;
  onRegenerate: () => void;
  suggestions: ClassroomSuggestion[];
  onSelectSuggestion: (target: ClassroomSuggestion) => void;
}

/**
 * The real conversation thread — desktop main pane and (via the same
 * component) the mobile message area. Replaces what used to be one
 * hardcoded "Newton's First Law" module card with actual ChatMessageView
 * turns from useAITeacherChat. Retry/Regenerate reuse the same combined
 * condition as AITeacherThread (the lesson-page panel already in
 * production) rather than inventing new logic.
 */
export default function ChatLearning({
  hasLesson,
  lessonTitle,
  messages,
  isStreaming,
  error,
  onRegenerate,
  suggestions,
  onSelectSuggestion,
}: ChatLearningProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const lastMessage = messages[messages.length - 1];
  const canRegenerate = !isStreaming && lastMessage?.role === "assistant" && lastMessage.content.length > 0;

  const handleCopy = (message: ChatMessageView) => {
    void navigator.clipboard.writeText(message.content).then(() => {
      setCopiedId(message.id);
      setTimeout(() => setCopiedId((current) => (current === message.id ? null : current)), 1500);
    });
  };

  return (
    <div className="flex-1 overflow-y-auto px-margin-desktop space-y-8 pb-40 scroll-smooth">
      <div className="max-w-4xl mx-auto w-full space-y-8 py-10">
        {!hasLesson ? (
          <div className="flex items-start gap-8 animate-in fade-in duration-500">
            <div className="novyra-orb flex-shrink-0 mt-2" />
            <div className="glass-card rounded-[24px] shadow-2xl bg-surface-container-low/40 p-10 flex-1 space-y-6">
              <p className="text-lg text-on-surface/80 leading-relaxed">
                Pick a lesson to start a real conversation with your AI Teacher.
              </p>
              {suggestions.length === 0 ? (
                <p className="text-on-surface-variant text-body-md">
                  No subjects selected yet — finish onboarding to get started.
                </p>
              ) : (
                <div className="space-y-2">
                  {suggestions.map((suggestion) => (
                    <button
                      key={`${suggestion.subjectId}-${suggestion.lessonId}`}
                      type="button"
                      disabled={isStreaming}
                      onClick={() => onSelectSuggestion(suggestion)}
                      className="w-full flex items-center justify-between gap-4 p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-primary/40 hover:bg-primary/5 transition-all text-left group disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase font-bold tracking-widest text-primary">
                          {suggestion.subjectTitle}
                        </p>
                        <p className="text-label-md font-medium text-on-surface truncate">{suggestion.lessonTitle}</p>
                        <p className="text-[11px] text-on-surface-variant truncate">{suggestion.chapterTitle}</p>
                      </div>
                      <ArrowRight
                        size={16}
                        className="shrink-0 text-primary group-hover:translate-x-1 transition-transform"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-start gap-8 animate-in fade-in duration-500">
            <div className="novyra-orb flex-shrink-0 mt-2" />
            <div className="glass-card rounded-[24px] shadow-2xl bg-surface-container-low/40 p-10 flex-1">
              <p className="text-lg text-on-surface/80 leading-relaxed">
                Ask a question about <span className="text-primary font-semibold">{lessonTitle}</span> to get started.
              </p>
            </div>
          </div>
        ) : (
          messages.map((message) =>
            message.role === "user" ? (
              <div key={message.id} className="flex justify-end animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="max-w-2xl bg-primary/15 border border-primary/20 text-on-surface px-6 py-4 rounded-[24px] rounded-tr-md text-body-md leading-relaxed whitespace-pre-line">
                  {message.content}
                </div>
              </div>
            ) : (
              <div
                key={message.id}
                className="flex items-start gap-8 group animate-in slide-in-from-bottom-4 duration-500"
              >
                <div className="novyra-orb flex-shrink-0 mt-2" />
                <div className="glass-card rounded-[24px] shadow-2xl bg-surface-container-low/40 p-8 flex-1 min-w-0">
                  {message.content ? (
                    <>
                      <p className="text-lg text-on-surface/90 leading-relaxed whitespace-pre-line">
                        {message.content}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopy(message)}
                        className="mt-4 flex items-center gap-1.5 text-xs text-on-surface-variant hover:text-primary transition-colors"
                      >
                        {copiedId === message.id ? (
                          <>
                            <Check size={12} className="text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy size={12} />
                            Copy
                          </>
                        )}
                      </button>
                    </>
                  ) : isStreaming && message.id === lastMessage?.id ? (
                    <div className="flex items-center gap-4 py-2 opacity-60">
                      <div className="thinking-indicator text-primary">
                        <div className="thinking-dot" />
                        <div className="thinking-dot" />
                        <div className="thinking-dot" />
                      </div>
                      <span className="text-label-md font-medium text-on-surface-variant italic">Thinking…</span>
                    </div>
                  ) : null}
                </div>
              </div>
            ),
          )
        )}

        {(canRegenerate || error) && (
          <div className="flex flex-col items-center gap-3 pt-2">
            {error && (
              <p className="text-red-400 text-body-md text-center" role="alert">
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={onRegenerate}
              className="flex items-center gap-1.5 text-xs text-primary hover:underline"
            >
              <RotateCcw size={12} />
              {error ? "Retry" : "Regenerate"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
