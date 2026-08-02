"use client";

import type { LessonDetail } from "@/lib/dal";
import BlockContentRenderer, { parseLessonContentBlocks } from "./BlockContentRenderer";

interface LessonContentCardProps {
  lesson: LessonDetail;
  chapterProgress: number;
}

const LESSON_TYPE_LABEL: Record<LessonDetail["lessonType"], string> = {
  CONCEPT: "Concept",
  PRACTICE: "Practice",
  REVISION: "Revision",
};

/** Lesson content only — no Notes/AI Teacher/Quiz/Flashcards sections here. Those are separate, later phases. */
export default function LessonContentCard({ lesson, chapterProgress }: LessonContentCardProps) {
  const contentBlocks = parseLessonContentBlocks(lesson.contentBlocks);

  return (
    <div className="glass-panel inner-glow rounded-2xl border border-white/5 p-8 space-y-6">
      <div>
        <div className="flex items-center justify-between gap-4 mb-2">
          <span className="px-3 py-1 text-primary tracking-wider bg-primary/10 rounded-full border border-primary/20 uppercase text-[12px]">
            Lesson {lesson.order}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-mono-sm text-on-surface-variant">Chapter Progress</span>
            <span className="text-mono-sm text-primary font-bold">{chapterProgress}%</span>
          </div>
        </div>
        <h1 className="font-headline-lg text-headline-lg text-white mb-3">{lesson.title}</h1>
        <div className="flex items-center gap-2 text-[11px] font-mono-sm text-on-surface-variant uppercase tracking-wide mb-3">
          <span>{LESSON_TYPE_LABEL[lesson.lessonType]}</span>
          {lesson.estimatedMinutes != null && (
            <>
              <span className="h-1 w-1 rounded-full bg-on-surface-variant" />
              <span>{lesson.estimatedMinutes} min</span>
            </>
          )}
        </div>
        <p className="text-on-surface-variant font-body-md leading-relaxed">{lesson.summary}</p>
      </div>

      {contentBlocks ? (
        <BlockContentRenderer blocks={contentBlocks} />
      ) : lesson.content ? (
        <p className="text-on-surface font-body-md leading-relaxed whitespace-pre-line">{lesson.content}</p>
      ) : (
        <div className="p-6 rounded-xl bg-surface-container-highest text-on-surface-variant text-center">
          Content coming soon.
        </div>
      )}

      {lesson.analogy && (
        <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
          <p className="text-xs font-mono-sm text-primary uppercase mb-1">Analogy</p>
          <p className="text-on-surface font-body-md leading-relaxed">{lesson.analogy}</p>
        </div>
      )}

      {lesson.formula && (
        <div className="p-4 bg-surface-container-highest rounded-xl text-center">
          <span className="font-mono-sm text-tertiary text-2xl font-bold tracking-widest">{lesson.formula}</span>
        </div>
      )}
    </div>
  );
}
