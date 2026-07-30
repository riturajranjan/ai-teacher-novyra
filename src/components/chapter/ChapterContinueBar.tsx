"use client";

import Link from "next/link";

import type { ContinueLesson } from "./ChapterDetailPage";

interface ChapterContinueBarProps {
  continueLesson: ContinueLesson | null;
  isChapterComplete: boolean;
  lessonCount: number;
}

/** The chapter page's real continue-learning affordance: next incomplete lesson, a completed state, or an honest empty state — never fabricated. */
export default function ChapterContinueBar({ continueLesson, isChapterComplete, lessonCount }: ChapterContinueBarProps) {
  if (lessonCount === 0) {
    return (
      <div className="p-4 rounded-2xl glass-panel inner-glow border border-white/5 text-on-surface-variant text-center font-body-md">
        No lessons yet.
      </div>
    );
  }

  if (isChapterComplete) {
    return (
      <div className="p-4 rounded-2xl glass-panel inner-glow border border-primary/20 text-center">
        <p className="text-primary font-bold font-headline-md">Chapter completed</p>
        <p className="text-on-surface-variant font-body-md mt-1">You&apos;ve finished every lesson here.</p>
      </div>
    );
  }

  if (!continueLesson) return null;

  return (
    <Link
      href={continueLesson.href}
      className="flex items-center justify-between p-4 rounded-2xl glass-panel inner-glow border border-white/5 hover:border-primary/30 transition-all group">
      <div>
        <p className="text-mono-sm text-on-surface-variant uppercase tracking-wide">Continue</p>
        <p className="font-headline-md text-white text-lg">{continueLesson.title}</p>
      </div>
      <span className="material-symbols-outlined text-primary group-hover:translate-x-1 transition-transform">
        arrow_forward
      </span>
    </Link>
  );
}
