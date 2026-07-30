"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowLeft } from "lucide-react";

import type { LessonNavigation } from "@/lib/contentDal";

import LessonCompleteButton from "./LessonCompleteButton";

interface LessonNavigationBarProps {
  lessonId: string;
  isCompleted: boolean;
  navigation: LessonNavigation;
}

/** Previous/Next/Back-to-chapter + the completion action — real navigation, never a fabricated "next" when the next lesson is still locked. */
export default function LessonNavigationBar({ lessonId, isCompleted, navigation }: LessonNavigationBarProps) {
  const { previousLesson, nextLesson, isChapterComplete, chapterHref } = navigation;

  return (
    <div className="glass-panel inner-glow rounded-2xl border border-white/5 p-6 space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <Link
          href={chapterHref}
          className="flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors text-sm font-label-md">
          <ArrowLeft size={16} />
          Back to Chapter
        </Link>
        <LessonCompleteButton lessonId={lessonId} isCompleted={isCompleted} />
      </div>

      <div className="flex items-center justify-between gap-4 pt-4 border-t border-white/5">
        {previousLesson ? (
          <Link
            href={previousLesson.href}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/10 hover:border-primary/30 transition-all text-sm text-on-surface max-w-[45%] truncate">
            <ChevronLeft size={16} className="shrink-0" />
            <span className="truncate">{previousLesson.title}</span>
          </Link>
        ) : (
          <span />
        )}

        {nextLesson ? (
          <Link
            href={nextLesson.href}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/10 hover:border-primary/30 transition-all text-sm text-on-surface max-w-[45%] truncate ml-auto">
            <span className="truncate">{nextLesson.title}</span>
            <ChevronRight size={16} className="shrink-0" />
          </Link>
        ) : isChapterComplete ? (
          <span className="text-primary font-bold text-sm ml-auto">Chapter completed</span>
        ) : null}
      </div>
    </div>
  );
}
