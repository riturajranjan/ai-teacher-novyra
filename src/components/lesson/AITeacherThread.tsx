"use client";

import { useEffect, useRef } from "react";
import { Send, RotateCcw, Square } from "lucide-react";

import type { ChatMessageView } from "@/hooks/useAITeacherChat";

interface AITeacherThreadProps {
  messages: ChatMessageView[];
  isStreaming: boolean;
  error: string | null;
  onSend: (text: string) => void;
  onRegenerate: () => void;
  onStop: () => void;
}

/** Real message thread shared by the desktop panel and mobile sheet — no mock conversation text, no fake "AI is speaking" indicator. */
export default function AITeacherThread({ messages, isStreaming, error, onSend, onRegenerate, onStop }: AITeacherThreadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const value = inputRef.current?.value.trim();
    if (!value || isStreaming) return;
    onSend(value);
    if (inputRef.current) inputRef.current.value = "";
  };

  const lastMessage = messages[messages.length - 1];
  const canRegenerate = !isStreaming && lastMessage?.role === "assistant" && lastMessage.content.length > 0;

  return (
    <div className="flex flex-col h-full min-h-0">
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-3 p-4">
        {messages.length === 0 && (
          <p className="text-on-surface-variant text-body-md text-center py-8">
            Ask a question about this lesson to get started.
          </p>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            className={`p-3 rounded-2xl text-body-md leading-relaxed whitespace-pre-line ${
              message.role === "user"
                ? "bg-primary/10 text-white ml-8 rounded-tr-none"
                : "bg-surface-container-high text-on-surface-variant mr-8 rounded-tl-none border border-white/5"
            }`}>
            {message.content || (isStreaming && message.id === lastMessage?.id ? "…" : "")}
          </div>
        ))}
        {error && (
          <p className="text-red-400 text-sm text-center" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="p-3 border-t border-white/5 space-y-2 shrink-0">
        {(canRegenerate || error) && (
          <button
            type="button"
            onClick={onRegenerate}
            className="flex items-center gap-1.5 text-xs text-primary hover:underline mx-auto">
            <RotateCcw size={12} />
            {error ? "Retry" : "Regenerate"}
          </button>
        )}
        <form onSubmit={handleSubmit} className="relative">
          <input
            ref={inputRef}
            type="text"
            placeholder="Ask a doubt about this lesson…"
            disabled={isStreaming}
            className="w-full bg-background border border-white/10 rounded-xl py-3 pl-4 pr-12 text-on-surface-variant text-body-md focus:border-primary/50 focus:ring-0 transition-all placeholder:text-outline-variant disabled:opacity-50"
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-surface-container-highest text-on-surface rounded-lg flex items-center justify-center">
              <Square size={14} />
            </button>
          ) : (
            <button
              type="submit"
              aria-label="Send"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-primary text-on-primary rounded-lg flex items-center justify-center">
              <Send size={14} />
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
