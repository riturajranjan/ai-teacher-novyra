"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { saveNote, deleteNote } from "@/app/actions/note";

export type NoteSaveStatus = "idle" | "unsaved" | "saving" | "saved" | "error";

interface UseLessonNotesParams {
  lessonId: string;
  initialContent: string;
  initialUpdatedAt: Date | null;
}

const AUTOSAVE_DELAY_MS = 1200;

/**
 * Debounced autosave over the real saveNote() server action — never a
 * fabricated "saved" state. Guards against duplicate in-flight requests: a
 * save already running suppresses a new one; if the text changed again
 * while it was running, exactly one more save is queued for the latest text
 * once it finishes, so edits never pile up into a stack of overlapping
 * requests.
 */
export function useLessonNotes({ lessonId, initialContent, initialUpdatedAt }: UseLessonNotesParams) {
  const [content, setContentState] = useState(initialContent);
  const [status, setStatus] = useState<NoteSaveStatus>(initialContent ? "saved" : "idle");
  const [error, setError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(initialUpdatedAt);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSavingRef = useRef(false);
  const latestContentRef = useRef(initialContent);
  const dirtySinceLastSaveRef = useRef(false);

  const runSave = useCallback(async () => {
    if (isSavingRef.current) return;

    let text = latestContentRef.current.trim();
    if (!text) return;

    isSavingRef.current = true;
    setStatus("saving");
    setError(null);

    // Loop instead of recursing: if the text changes again while a save is
    // in flight, one more save runs for the latest text once this one
    // finishes — never a backlog of stacked requests, and never a second
    // concurrent request racing this one.
    for (;;) {
      dirtySinceLastSaveRef.current = false;
      const result = await saveNote({ lessonId, content: text });

      if (result?.error) {
        isSavingRef.current = false;
        setStatus("error");
        setError(result.error);
        return;
      }

      setLastSavedAt(new Date());
      if (!dirtySinceLastSaveRef.current) break;

      text = latestContentRef.current.trim();
      if (!text) break; // cleared while saving — stop rather than saving empty content
    }

    isSavingRef.current = false;
    setStatus("saved");
  }, [lessonId]);

  const scheduleSave = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => void runSave(), AUTOSAVE_DELAY_MS);
  }, [runSave]);

  const setContent = useCallback(
    (text: string) => {
      setContentState(text);
      latestContentRef.current = text;
      if (isSavingRef.current) dirtySinceLastSaveRef.current = true;

      if (!text.trim()) {
        // Empty content is never autosaved (saveNote rejects it) — clearing
        // the textarea doesn't silently delete the note; Delete does that.
        if (debounceRef.current) clearTimeout(debounceRef.current);
        setStatus("idle");
        return;
      }

      setStatus("unsaved");
      scheduleSave();
    },
    [scheduleSave],
  );

  const saveNow = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    void runSave();
  }, [runSave]);

  const remove = useCallback(async () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setStatus("saving");
    setError(null);

    const result = await deleteNote({ lessonId });
    if (result?.error) {
      setStatus("error");
      setError(result.error);
      return false;
    }

    setContentState("");
    latestContentRef.current = "";
    setLastSavedAt(null);
    setStatus("idle");
    return true;
  }, [lessonId]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  return { content, setContent, status, error, lastSavedAt, saveNow, retry: saveNow, remove };
}
