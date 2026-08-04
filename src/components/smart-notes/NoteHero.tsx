import Link from "next/link";
import React from "react";

import type { NoteSummary } from "@/app/actions/note";

function lessonHref(note: NoteSummary): string {
  return `/subject/${note.subjectId}/chapter/${note.chapterId}/lesson/${note.lessonId}`;
}

/** Real aggregate stats over the user's own notes — no fake "18 AI Notes"/"78% Mastery". */
const NoteHero = ({ notes }: { notes: NoteSummary[] }) => {
  const mostRecent = notes[0] ?? null; // already sorted by updatedAt desc
  const subjectCount = new Set(notes.map((note) => note.subjectId)).size;

  return (
    <>
      <div className="glass-panel md:hidden p-stack-md rounded-2xl flex justify-between items-center overflow-hidden relative">
        <div className="relative z-10">
          <h2 className="font-headline-md text-headline-md text-on-surface mb-1">Your Notes</h2>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-tertiary" />
            <p className="font-label-md text-label-md text-tertiary">
              {mostRecent ? `Last edited ${mostRecent.lessonTitle}` : "No notes yet"}
            </p>
          </div>
        </div>
        <div className="relative z-10 text-right">
          <div className="text-primary font-mono-sm text-mono-sm mb-1">{notes.length} notes</div>
        </div>
        {/* Subtle graphic background for the card */}
        <div className="absolute right-[-20px] top-[-20px] opacity-10">
          <span className="material-symbols-outlined text-[100px]" style={{ fontVariationSettings: '"FILL" 1' }}>
            school
          </span>
        </div>
      </div>
      <div
        className="hidden md:block glass-card inner-glow p-8 rounded-xl relative overflow-hidden group"
        style={{ transform: "translateY(0px)" }}
      >
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <span className="bg-primary/20 text-primary px-3 py-1 rounded-full text-xs font-mono-sm uppercase tracking-wider">
              Your Notes
            </span>
            {subjectCount > 0 && (
              <span className="text-on-surface-variant text-sm">
                • {subjectCount} {subjectCount === 1 ? "subject" : "subjects"}
              </span>
            )}
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface mb-6">
            {mostRecent ? `Last edited: ${mostRecent.lessonTitle}` : "Start taking notes from any lesson"}
          </h1>
          <div className="flex items-center gap-10 mb-8">
            <div className="flex flex-col">
              <span className="text-3xl font-bold ai-gradient-text">{notes.length}</span>
              <span className="text-sm text-on-surface-variant">Notes</span>
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-bold ai-gradient-text">
                {notes.filter((note) => note.isPinned).length}
              </span>
              <span className="text-sm text-on-surface-variant">Pinned</span>
            </div>
            <div className="flex-1" />
            {mostRecent && (
              <Link
                href={lessonHref(mostRecent)}
                className="bg-primary hover:brightness-110 text-on-primary px-stack-lg py-4 rounded-lg font-bold transition-all shadow-primary-container/20 shadow-xl flex items-center gap-2"
              >
                <span>Continue Editing</span>
                <span className="material-symbols-outlined">play_arrow</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default NoteHero;
