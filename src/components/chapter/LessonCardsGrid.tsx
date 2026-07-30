"use client";

import Link from "next/link";
import { CheckCircle2, Lock } from "lucide-react";

import type { LessonWithMeta } from "./ChapterDetailPage";

interface LessonCardsGridProps {
  subjectId: number;
  chapterId: string;
  lessons: LessonWithMeta[];
}

const LESSON_TYPE_LABEL: Record<LessonWithMeta["lessonType"], string> = {
  CONCEPT: "Concept",
  PRACTICE: "Practice",
  REVISION: "Revision",
};

/** Real-data counterpart to the static LessonCards.tsx (used only by the legacy /chapter route). */
export default function LessonCardsGrid({ subjectId, chapterId, lessons }: LessonCardsGridProps) {
  if (lessons.length === 0) {
    return (
      <div className="p-6 rounded-2xl glass-panel inner-glow border border-white/5 text-on-surface-variant">
        No lessons yet.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {lessons.map((lesson) => {
        const cardBody = (
          <>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
                  <span className="material-symbols-outlined" data-icon="functions">
                    functions
                  </span>
                </div>
                <h4 className="font-headline-md text-white text-lg truncate">{lesson.title}</h4>
              </div>
              {lesson.isCompleted ? (
                <CheckCircle2 className="text-primary shrink-0" size={20} aria-label="Completed" />
              ) : lesson.isLocked ? (
                <Lock className="text-on-surface-variant shrink-0" size={18} aria-label="Locked" />
              ) : null}
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono-sm text-on-surface-variant uppercase tracking-wide">
              <span>{LESSON_TYPE_LABEL[lesson.lessonType]}</span>
              {lesson.estimatedMinutes != null && (
                <>
                  <span className="h-1 w-1 rounded-full bg-on-surface-variant" />
                  <span>{lesson.estimatedMinutes} min</span>
                </>
              )}
            </div>
            <p className="text-on-surface-variant font-body-md leading-relaxed line-clamp-3">
              {lesson.summary || "Content coming soon."}
            </p>
            {lesson.formula && (
              <div className="p-4 bg-surface-container-highest rounded-xl text-center">
                <span className="font-mono-sm text-tertiary text-2xl font-bold tracking-widest">{lesson.formula}</span>
              </div>
            )}
          </>
        );

        if (lesson.isLocked) {
          return (
            <div
              key={lesson.id}
              aria-disabled="true"
              className="p-6 rounded-2xl glass-panel inner-glow border border-white/5 space-y-4 opacity-50 cursor-not-allowed">
              {cardBody}
            </div>
          );
        }

        return (
          <Link
            key={lesson.id}
            href={`/subject/${subjectId}/chapter/${chapterId}/lesson/${lesson.id}`}
            className="p-6 rounded-2xl glass-panel inner-glow border border-white/5 space-y-4 hover:border-primary/30 transition-all cursor-pointer group block">
            {cardBody}
          </Link>
        );
      })}
    </div>
  );
}
