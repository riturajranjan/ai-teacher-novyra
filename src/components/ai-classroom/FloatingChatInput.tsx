"use client";

import { useRef } from "react";
import { Square } from "lucide-react";

interface FloatingChatInputProps {
  hasLesson: boolean;
  isStreaming: boolean;
  lessonTitle: string | null;
  onSend: (text: string) => void;
  onStop: () => void;
}

/** Real desktop composer — Attach and Mic are honestly disabled (no file-upload or speech-to-text backend exists) rather than pretending to work. */
export default function FloatingChatInput({
  hasLesson,
  isStreaming,
  lessonTitle,
  onSend,
  onStop,
}: FloatingChatInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const disabled = !hasLesson || isStreaming;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const value = inputRef.current?.value.trim();
    if (!value || disabled) return;
    onSend(value);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <form onSubmit={handleSubmit} className="absolute bottom-10 left-1/2 -translate-x-1/2 w-full max-w-4xl px-8">
      <div className="glass-card rounded-[32px] p-2.5 flex items-center gap-4 border border-white/20 shadow-[0_30px_60px_rgba(0,0,0,0.6)] group/input">
        <button
          type="button"
          disabled
          title="Attachments aren't supported yet"
          aria-disabled="true"
          className="w-14 h-14 flex items-center justify-center rounded-[24px] text-on-surface-variant/40 bg-white/5 cursor-not-allowed"
        >
          <span className="material-symbols-outlined text-2xl">attach_file</span>
        </button>
        <input
          ref={inputRef}
          className="flex-1 bg-transparent border-none focus:ring-0 text-lg text-on-surface placeholder:text-on-surface-variant/40 px-4 disabled:opacity-50"
          placeholder={hasLesson ? `Ask your mentor about ${lessonTitle}...` : "Select a lesson to start chatting..."}
          type="text"
          disabled={!hasLesson || isStreaming}
        />
        <div className="flex items-center gap-3 pr-2">
          <button
            type="button"
            disabled
            title="Voice input isn't available yet"
            aria-disabled="true"
            className="w-14 h-14 flex items-center justify-center rounded-[24px] text-on-surface-variant/40 bg-white/5 cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-2xl">mic</span>
          </button>
          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating"
              className="bg-surface-container-highest text-on-surface w-14 h-14 flex items-center justify-center rounded-[24px] shadow-2xl hover:scale-105 active:scale-95 transition-all"
            >
              <Square size={20} />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!hasLesson}
              aria-label="Send"
              className="bg-primary text-on-primary w-14 h-14 flex items-center justify-center rounded-[24px] shadow-2xl hover:scale-105 active:scale-95 transition-all disabled:opacity-40 disabled:hover:scale-100"
            >
              <span className="material-symbols-outlined text-2xl">send</span>
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
