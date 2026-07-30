"use client";

import Link from "next/link";

import type { LessonQuizSummary } from "@/lib/quizDal";

interface LessonQuizListProps {
  quizzes: LessonQuizSummary[];
}

const DIFFICULTY_LABEL: Record<LessonQuizSummary["difficulty"], string> = {
  EASY: "Easy",
  MEDIUM: "Medium",
  HARD: "Hard",
};

function formatEstimatedTime(seconds: number | null): string {
  if (seconds === null) return "Untimed";
  const minutes = Math.round(seconds / 60);
  return `${minutes} min`;
}

/** Real quizzes for this lesson only — no mock arrays, honest "no quizzes yet" when the lesson has none. */
export default function LessonQuizList({ quizzes }: LessonQuizListProps) {
  if (quizzes.length === 0) {
    return (
      <div className="p-6 rounded-2xl glass-panel inner-glow border border-white/5 text-on-surface-variant text-center">
        No quizzes yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="font-headline-md text-white text-lg">Quizzes</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {quizzes.map((quiz) => {
          const isAttempted = quiz.attemptCount > 0;
          return (
            <Link
              key={quiz.id}
              href={quiz.href}
              className="p-5 rounded-2xl glass-panel inner-glow border border-white/5 hover:border-primary/30 transition-all space-y-3 block">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-headline-md text-white">{quiz.title}</h4>
                <span className="px-2 py-0.5 rounded bg-white/5 text-on-surface-variant text-[10px] font-bold uppercase tracking-widest shrink-0">
                  {DIFFICULTY_LABEL[quiz.difficulty]}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono-sm text-on-surface-variant uppercase tracking-wide">
                <span>
                  {quiz.questionCount} {quiz.questionCount === 1 ? "Question" : "Questions"}
                </span>
                <span className="h-1 w-1 rounded-full bg-on-surface-variant" />
                <span>{formatEstimatedTime(quiz.timeLimitSeconds)}</span>
              </div>
              <div className="flex items-center justify-between">
                {isAttempted ? (
                  <span className="text-primary text-sm font-bold">Best: {quiz.bestScore}%</span>
                ) : (
                  <span className="text-on-surface-variant text-sm">Not started</span>
                )}
                <span className="text-primary text-sm font-bold">{isAttempted ? "Retry" : "Start Quiz"}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
