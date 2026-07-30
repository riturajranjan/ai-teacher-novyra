"use client";

import { useAITeacherChat, type ChatMessageView } from "@/hooks/useAITeacherChat";

import AITeacherThread from "./AITeacherThread";

interface AITeacherPanelProps {
  subjectId: number;
  chapterId: string;
  lessonId: string;
  initialMessages: ChatMessageView[];
}

/** Desktop sidebar AI Teacher — real conversation, same glass-panel visual language as the original static widget. */
export default function AITeacherPanel({ subjectId, chapterId, lessonId, initialMessages }: AITeacherPanelProps) {
  const { messages, isStreaming, error, sendMessage, regenerate, stop } = useAITeacherChat({
    subjectId,
    chapterId,
    lessonId,
    initialMessages,
  });

  return (
    <div className="flex flex-col rounded-2xl glass-panel inner-glow border border-primary/20 overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] h-[520px]">
      <div className="bg-primary/5 p-4 flex items-center gap-3 border-b border-white/5 shrink-0">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
          <span className="material-symbols-outlined">auto_awesome</span>
        </div>
        <div>
          <h4 className="font-label-md text-white">AI Teacher</h4>
          <p className="text-[10px] text-primary uppercase font-bold tracking-widest">
            {isStreaming ? "Thinking…" : "Ask anything about this lesson"}
          </p>
        </div>
      </div>
      <AITeacherThread
        messages={messages}
        isStreaming={isStreaming}
        error={error}
        onSend={sendMessage}
        onRegenerate={regenerate}
        onStop={stop}
      />
    </div>
  );
}
