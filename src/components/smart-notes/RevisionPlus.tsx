import Link from "next/link";
import React from "react";

import type { NoteSummary } from "@/app/actions/note";
import { formatRelativeTime } from "@/lib/activityDisplay";

function lessonHref(note: NoteSummary): string {
  return `/subject/${note.subjectId}/chapter/${note.chapterId}/lesson/${note.lessonId}`;
}

const RECENT_LIMIT = 5;

/** Real recently-edited notes — replaces the old fake "92% Retention Score" and "Forgotten Topics (AI Prediction)" list, neither of which was backed by any computation. */
const RevisionPlus = ({ notes }: { notes: NoteSummary[] }) => {
  const recent = notes.slice(0, RECENT_LIMIT); // already sorted by updatedAt desc

  return (
    <div className="glass-card inner-glow p-6 rounded-xl">
      <h3 className="text-sm font-mono-sm text-on-surface-variant uppercase tracking-widest mb-6">Recently Edited</h3>
      {recent.length === 0 ? (
        <p className="text-sm text-on-surface-variant">No notes edited yet.</p>
      ) : (
        <ul className="space-y-4">
          {recent.map((note) => (
            <li key={note.id}>
              <Link href={lessonHref(note)} className="flex items-center gap-3 group">
                <span className="material-symbols-outlined text-primary text-[18px] shrink-0">description</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-on-surface truncate group-hover:text-primary transition-colors">
                    {note.lessonTitle}
                  </p>
                  <p className="text-[11px] text-on-surface-variant">
                    {note.subjectTitle} • {formatRelativeTime(note.updatedAt)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default RevisionPlus;
