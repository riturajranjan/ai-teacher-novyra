"use client";

import { useMemo, useState } from "react";

import type { NoteSummary } from "@/app/actions/note";
import { toggleNotePinned, deleteNote } from "@/app/actions/note";
import DashboardLayout from "../layout/DashboardLayout";
import DashbordLayout from "./DashbordLayout";
import MobileLayout from "./MobileLayout";
import { MobileHeader } from "../dashboard/mobile";
import MobileMenu from "../layout/MobileMenu";

export interface NotesViewState {
  notes: NoteSummary[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filteredNotes: NoteSummary[];
  isSearching: boolean;
  pendingNoteId: string | null;
  onTogglePin: (lessonId: string) => void;
  onDelete: (lessonId: string) => void;
}

function matchesQuery(note: NoteSummary, query: string): boolean {
  const q = query.toLowerCase();
  return (
    note.content.toLowerCase().includes(q) ||
    note.lessonTitle.toLowerCase().includes(q) ||
    note.chapterTitle.toLowerCase().includes(q) ||
    note.subjectTitle.toLowerCase().includes(q)
  );
}

/**
 * Real notes, loaded server-side (see app/smart-notes/page.tsx) via the
 * existing getNotesForUser() action — this component only owns UI state
 * (search text, which note has a pin/delete request in flight). Search is
 * client-side filtering over the already-fetched list rather than a
 * server round-trip per keystroke.
 */
export default function Notes({ initialNotes }: { initialNotes: NoteSummary[] }) {
  const [notes, setNotes] = useState<NoteSummary[]>(initialNotes);
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingNoteId, setPendingNoteId] = useState<string | null>(null);

  const filteredNotes = useMemo(() => {
    const query = searchQuery.trim();
    if (!query) return notes;
    return notes.filter((note) => matchesQuery(note, query));
  }, [notes, searchQuery]);

  const handleTogglePin = (lessonId: string) => {
    setPendingNoteId(lessonId);
    void toggleNotePinned({ lessonId }).then((result) => {
      setPendingNoteId(null);
      if ("isPinned" in result) {
        setNotes((prev) =>
          prev.map((note) => (note.lessonId === lessonId ? { ...note, isPinned: result.isPinned } : note)),
        );
      }
    });
  };

  const handleDelete = (lessonId: string) => {
    setPendingNoteId(lessonId);
    void deleteNote({ lessonId }).then((result) => {
      setPendingNoteId(null);
      if (!result?.error) {
        setNotes((prev) => prev.filter((note) => note.lessonId !== lessonId));
      }
    });
  };

  const state: NotesViewState = {
    notes,
    searchQuery,
    setSearchQuery,
    filteredNotes,
    isSearching: searchQuery.trim().length > 0,
    pendingNoteId,
    onTogglePin: handleTogglePin,
    onDelete: handleDelete,
  };

  return (
    <>
      <div className="hidden lg:block">
        <DashboardLayout>
          <DashbordLayout state={state} />
        </DashboardLayout>
      </div>
      <div className="md:hidden">
        <MobileHeader />
        <MobileLayout state={state} />
        <MobileMenu />
      </div>
    </>
  );
}
