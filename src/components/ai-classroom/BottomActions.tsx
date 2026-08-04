"use client";

import { useRef } from "react";
import Link from "next/link";
import { Brain, ClipboardCheck, TrendingUp, Bookmark, Plus, Mic, ArrowUp, Square } from "lucide-react";

interface BottomActionsProps {
  hasLesson: boolean;
  isStreaming: boolean;
  lessonTitle: string | null;
  lessonHref: string | null;
  onSend: (text: string) => void;
  onStop: () => void;
}

/**
 * Real mobile composer + quick-action chips. "Simplify" and "Check
 * Readiness" send a real prompt through the same sendMessage the composer
 * uses (a genuine AI Teacher reply, not a canned one) — reusing the quiz
 * performance context that's already in every prompt (see PromptBuilder)
 * rather than inventing a second readiness metric. "Practice Quiz" links to
 * the lesson's own real quiz list (no fabricated quizId). "Save Module" and
 * mic input are honestly disabled — no bookmark/speech-to-text backend
 * exists to wire them to.
 */
export default function BottomActions({
  hasLesson,
  isStreaming,
  lessonTitle,
  lessonHref,
  onSend,
  onStop,
}: BottomActionsProps) {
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
    <div className="fixed bottom-[105px] md:bottom-0 inset-x-0 z-50 lg:hidden">
      <div className="bg-gradient-to-t from-background via-background/95 to-transparent pt-8">
        <div className="px-margin-mobile">
          <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-5">
            <button
              type="button"
              disabled={!hasLesson}
              onClick={() => onSend("Can you simplify this concept for me?")}
              className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-full glass-card border border-white/5 disabled:opacity-40"
            >
              <Brain size={16} className="text-primary" />
              <span className="text-xs font-semibold">Simplify</span>
            </button>

            {lessonHref ? (
              <Link
                href={lessonHref}
                className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-full glass-card border border-white/5"
              >
                <ClipboardCheck size={16} className="text-primary" />
                <span className="text-xs font-semibold">Practice Quiz</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled
                title="Select a lesson first"
                className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-full glass-card border border-white/5 opacity-40 cursor-not-allowed"
              >
                <ClipboardCheck size={16} className="text-primary" />
                <span className="text-xs font-semibold">Practice Quiz</span>
              </button>
            )}

            <button
              type="button"
              disabled={!hasLesson}
              onClick={() => onSend("Based on my quiz performance, how ready am I for this topic?")}
              className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-full glass-card border border-white/5 disabled:opacity-40"
            >
              <TrendingUp size={16} className="text-primary" />
              <span className="text-xs font-semibold">Check Readiness</span>
            </button>

            <button
              type="button"
              disabled
              title="Saving modules isn't available yet"
              className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-full glass-card border border-white/5 opacity-40 cursor-not-allowed"
            >
              <Bookmark size={16} className="text-primary" />
              <span className="text-xs font-semibold">Save Module</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="glass-card rounded-[28px] p-2 flex items-center gap-2">
            <button
              type="button"
              disabled
              title="Attachments aren't supported yet"
              className="h-11 w-11 rounded-full flex items-center justify-center text-on-surface-variant/40 cursor-not-allowed"
            >
              <Plus size={20} />
            </button>

            <input
              ref={inputRef}
              placeholder={hasLesson ? `Ask about ${lessonTitle}...` : "Select a lesson to start chatting..."}
              disabled={!hasLesson || isStreaming}
              className="flex-1 bg-transparent outline-none px-2 disabled:opacity-50"
            />

            <button
              type="button"
              disabled
              title="Voice input isn't available yet"
              className="h-11 w-11 rounded-full bg-surface-container-high flex items-center justify-center text-tertiary/40 cursor-not-allowed"
            >
              <Mic size={18} />
            </button>

            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop generating"
                className="h-11 w-11 rounded-full bg-surface-container-highest text-on-surface flex items-center justify-center"
              >
                <Square size={16} />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!hasLesson}
                aria-label="Send"
                className="h-11 w-11 rounded-full bg-primary text-on-primary flex items-center justify-center disabled:opacity-40"
              >
                <ArrowUp size={18} />
              </button>
            )}
          </form>

          <div className="flex items-center justify-center gap-1 h-4 mt-3 opacity-40">
            <div className="waveform-bar w-0.5 bg-primary rounded-full" style={{ animationDelay: "0s", height: 4 }} />
            <div
              className="waveform-bar w-0.5 bg-tertiary rounded-full"
              style={{ animationDelay: "0.1s", height: 6 }}
            />
            <div className="waveform-bar w-0.5 bg-white rounded-full" style={{ animation: "none", height: 10 }} />
            <div
              className="waveform-bar w-0.5 bg-tertiary rounded-full"
              style={{ animationDelay: "0.3s", height: 6 }}
            />
            <div className="waveform-bar w-0.5 bg-primary rounded-full" style={{ animationDelay: "0.4s", height: 4 }} />
          </div>
        </div>
      </div>
    </div>
  );
}
