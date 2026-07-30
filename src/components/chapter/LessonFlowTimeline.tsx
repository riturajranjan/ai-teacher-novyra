"use client";

import { CheckCircle2, Lock } from "lucide-react";

import type { LessonWithMeta } from "./ChapterDetailPage";

interface LessonFlowTimelineProps {
  lessons: LessonWithMeta[];
}

/** Real-data counterpart to the static LessonFlow.tsx (used only by the legacy /chapter route). Status reflects real completion/lock state — never index-based fakery. */
export default function LessonFlowTimeline({ lessons }: LessonFlowTimelineProps) {
  const currentLesson = lessons.find((lesson) => !lesson.isCompleted && !lesson.isLocked);

  return (
    <div className="p-6 rounded-2xl glass-panel inner-glow border border-white/5">
      <h4 className="font-headline-md text-white text-lg mb-6 flex items-center justify-between">
        Lesson Flow
        <span className="text-mono-sm text-primary">
          {lessons.length} {lessons.length === 1 ? "Lesson" : "Lessons"}
        </span>
      </h4>

      {lessons.length === 0 ? (
        <p className="text-on-surface-variant text-mono-sm">No lessons yet.</p>
      ) : (
        <div className="space-y-0 relative">
          <div className="absolute left-[11px] top-4 bottom-4 w-0.5 bg-white/5"></div>

          {lessons.map((lesson, index) => {
            const isLast = index === lessons.length - 1;
            const isCurrent = lesson.id === currentLesson?.id;
            const dimmed = !isCurrent && !lesson.isCompleted;

            const statusLabel = lesson.isCompleted
              ? "COMPLETED"
              : isCurrent
                ? "CURRENT LESSON"
                : lesson.isLocked
                  ? "LOCKED"
                  : `Lesson ${lesson.order}`;

            return (
              <div key={lesson.id} className={`relative pl-10 ${isLast ? "" : "pb-8"} ${dimmed ? "opacity-40" : ""}`}>
                {lesson.isCompleted ? (
                  <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center border-4 border-background z-10">
                    <CheckCircle2 className="text-primary" size={14} />
                  </div>
                ) : isCurrent ? (
                  <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-primary flex items-center justify-center border-4 border-background z-10 ai-pulse">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                ) : (
                  <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-white/10 flex items-center justify-center border-4 border-background z-10">
                    {lesson.isLocked && <Lock className="text-on-surface-variant" size={10} />}
                  </div>
                )}
                <p
                  className={`text-mono-sm mb-1 ${isCurrent ? "text-primary font-bold" : "text-on-surface-variant"}`}>
                  {statusLabel}
                </p>
                <h5 className={`font-label-md ${isCurrent ? "text-white text-lg" : "text-on-surface"}`}>
                  {lesson.title}
                </h5>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
