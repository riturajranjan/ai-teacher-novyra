"use client";

import Link from "next/link";
import React from "react";

import type { NoteSummary } from "@/app/actions/note";
import { formatRelativeTime } from "@/lib/activityDisplay";
import type { NotesViewState } from "./Notes";

function lessonHref(note: NoteSummary): string {
  return `/subject/${note.subjectId}/chapter/${note.chapterId}/lesson/${note.lessonId}`;
}

function excerpt(content: string, max = 160): string {
  const trimmed = content.trim();
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}

interface NoteCardProps {
  note: NoteSummary;
  isPending: boolean;
  onTogglePin: (lessonId: string) => void;
  onDelete: (lessonId: string) => void;
}

function NoteCard({ note, isPending, onTogglePin, onDelete }: NoteCardProps) {
  return (
    <div className="glass-card inner-glow p-6 rounded-xl hover:border-primary/50 transition-all group flex flex-col h-full">
      <div className="flex justify-between items-start mb-4">
        <span className="text-xs font-mono-sm text-on-surface-variant bg-surface-container-high px-2 py-1 rounded uppercase tracking-wider">
          {note.subjectTitle}
        </span>
        <button
          type="button"
          disabled={isPending}
          onClick={() => onTogglePin(note.lessonId)}
          aria-label={note.isPinned ? "Unpin note" : "Pin note"}
          title={note.isPinned ? "Unpin note" : "Pin note"}
          className={`shrink-0 transition-colors disabled:opacity-40 ${
            note.isPinned ? "text-primary" : "text-on-surface-variant hover:text-primary"
          }`}
        >
          <span
            className="material-symbols-outlined text-[20px]"
            style={note.isPinned ? { fontVariationSettings: '"FILL" 1' } : undefined}
          >
            push_pin
          </span>
        </button>
      </div>
      <Link href={lessonHref(note)} className="flex-grow">
        <h3 className="font-headline-md text-headline-md text-on-surface mb-2 group-hover:text-primary transition-colors">
          {note.lessonTitle}
        </h3>
        <p className="text-on-surface-variant text-sm mb-4 whitespace-pre-line">{excerpt(note.content)}</p>
      </Link>
      <div className="flex items-center justify-between mt-auto pt-2">
        <span className="text-[11px] text-on-surface-variant">Edited {formatRelativeTime(note.updatedAt)}</span>
        <div className="flex gap-2">
          <Link
            href={lessonHref(note)}
            className="px-3 py-1 bg-surface-variant/40 rounded-full text-xs hover:bg-primary/20 transition-colors"
          >
            Edit
          </Link>
          <button
            type="button"
            disabled={isPending}
            onClick={() => onDelete(note.lessonId)}
            className="px-3 py-1 bg-surface-variant/40 rounded-full text-xs hover:bg-red-400/20 hover:text-red-400 transition-colors disabled:opacity-40"
          >
            {isPending ? "…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** The real notes grid — pinned + all notes, or live search results. Replaces the old hardcoded "Newton's Laws" collapsible/card mockups. */
export default function SummaryCard({ state }: { state: NotesViewState }) {
  const { notes, filteredNotes, isSearching, searchQuery, pendingNoteId, onTogglePin, onDelete } = state;

  if (notes.length === 0) {
    return (
      <div className="glass-card inner-glow rounded-xl p-10 text-center flex flex-col items-center gap-3">
        <span className="material-symbols-outlined text-primary text-[40px]">note_add</span>
        <h3 className="font-headline-md text-headline-md text-on-surface">No notes yet</h3>
        <p className="text-on-surface-variant text-sm max-w-sm">
          Create your first note from any lesson — open a lesson and start typing in its Notes panel.
        </p>
      </div>
    );
  }

  if (isSearching) {
    return (
      <section className="space-y-stack-md">
        <h3 className="font-headline-md text-[18px] text-on-surface">
          {filteredNotes.length} {filteredNotes.length === 1 ? "result" : "results"} for &ldquo;{searchQuery}&rdquo;
        </h3>
        {filteredNotes.length === 0 ? (
          <p className="text-on-surface-variant text-sm">No notes match that search.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-stack-md">
            {filteredNotes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                isPending={pendingNoteId === note.lessonId}
                onTogglePin={onTogglePin}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </section>
    );
  }

  const pinned = notes.filter((note) => note.isPinned);
  const rest = notes.filter((note) => !note.isPinned);

  return (
    <div className="space-y-stack-lg">
      {pinned.length > 0 && (
        <section className="space-y-stack-md">
          <h3 className="font-headline-md text-[18px] text-on-surface flex items-center gap-2">
            <span
              className="material-symbols-outlined text-primary text-[18px]"
              style={{ fontVariationSettings: '"FILL" 1' }}
            >
              push_pin
            </span>
            Pinned
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-stack-md">
            {pinned.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                isPending={pendingNoteId === note.lessonId}
                onTogglePin={onTogglePin}
                onDelete={onDelete}
              />
            ))}
          </div>
        </section>
      )}
      <section className="space-y-stack-md">
        <h3 className="font-headline-md text-[18px] text-on-surface">All Notes</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-stack-md">
          {rest.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              isPending={pendingNoteId === note.lessonId}
              onTogglePin={onTogglePin}
              onDelete={onDelete}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
