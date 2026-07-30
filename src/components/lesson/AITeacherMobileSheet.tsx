"use client";

import { useState } from "react";
import { Bot, X } from "lucide-react";

import { useAITeacherChat, type ChatMessageView } from "@/hooks/useAITeacherChat";

import AITeacherThread from "./AITeacherThread";

interface AITeacherMobileSheetProps {
  subjectId: number;
  chapterId: string;
  lessonId: string;
  initialMessages: ChatMessageView[];
}

/** Mobile AI Teacher — a floating toggle that opens a real conversation sheet, replacing the old fixed decorative footer. */
export default function AITeacherMobileSheet({ subjectId, chapterId, lessonId, initialMessages }: AITeacherMobileSheetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { messages, isStreaming, error, sendMessage, regenerate, stop } = useAITeacherChat({
    subjectId,
    chapterId,
    lessonId,
    initialMessages,
  });

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open AI Teacher"
        className="fixed bottom-24 right-5 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-primary to-tertiary flex items-center justify-center shadow-lg lg:hidden">
        <Bot size={22} className="text-white" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setIsOpen(false)} />
          <div className="relative glass-card border-t border-primary/20 rounded-t-3xl h-[70vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-white/5 shrink-0">
              <h4 className="font-semibold text-white">AI Teacher</h4>
              <button type="button" onClick={() => setIsOpen(false)} aria-label="Close" className="text-on-surface-variant">
                <X size={20} />
              </button>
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
        </div>
      )}
    </>
  );
}
