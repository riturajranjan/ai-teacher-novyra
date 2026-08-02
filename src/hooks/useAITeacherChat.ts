"use client";

import { useCallback, useRef, useState } from "react";

export interface ChatMessageView {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface UseAITeacherChatParams {
  subjectId: number;
  chapterId: string;
  lessonId: string;
  initialMessages: ChatMessageView[];
}

type StreamChunk = { type: "text"; text: string } | { type: "done" } | { type: "error"; error: string };

/** Client-side chat state: real streaming via fetch + ReadableStream, never a mock render loop. Retry and Regenerate both call the same server operation (see chatService.regenerateLastResponse) since both mean "produce a fresh reply to the last question." */
export function useAITeacherChat({ subjectId, chapterId, lessonId, initialMessages }: UseAITeacherChatParams) {
  const [messages, setMessages] = useState<ChatMessageView[]>(initialMessages);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const runRequest = useCallback(
    async (body: Record<string, unknown>, assistantMessageId: string) => {
      setError(null);
      setIsStreaming(true);
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const response = await fetch("/api/ai-teacher/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subjectId, chapterId, lessonId, ...body }),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          const message = response.ok ? "" : await response.text().catch(() => "");
          throw new Error(message || "AI Teacher is unavailable right now.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.trim()) continue;
            const chunk = JSON.parse(line) as StreamChunk;
            if (chunk.type === "text") {
              setMessages((prev) =>
                prev.map((message) =>
                  message.id === assistantMessageId ? { ...message, content: message.content + chunk.text } : message,
                ),
              );
            } else if (chunk.type === "error") {
              setError(chunk.error);
            }
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          // Stopped intentionally — whatever streamed so far stays in state.
        } else {
          setError(err instanceof Error ? err.message : "Something went wrong.");
        }
      } finally {
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    [subjectId, chapterId, lessonId],
  );

  const sendMessage = useCallback(
    (text: string) => {
      const userMessageId = `local-${Date.now()}-user`;
      const assistantMessageId = `local-${Date.now()}-assistant`;
      setMessages((prev) => [
        ...prev,
        { id: userMessageId, role: "user", content: text },
        { id: assistantMessageId, role: "assistant", content: "" },
      ]);
      void runRequest({ action: "send", message: text }, assistantMessageId);
    },
    [runRequest],
  );

  const regenerate = useCallback(() => {
    const assistantMessageId = `local-${Date.now()}-assistant`;
    let hasUserMessage = false;

    setMessages((prev) => {
      const lastUserOffsetFromEnd = [...prev].reverse().findIndex((message) => message.role === "user");
      if (lastUserOffsetFromEnd === -1) return prev;
      hasUserMessage = true;
      const keepThrough = prev.length - lastUserOffsetFromEnd; // drop everything after the last user message
      return [...prev.slice(0, keepThrough), { id: assistantMessageId, role: "assistant", content: "" }];
    });

    if (hasUserMessage) void runRequest({ action: "regenerate" }, assistantMessageId);
  }, [runRequest]);

  const stop = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  return { messages, isStreaming, error, sendMessage, regenerate, stop };
}
