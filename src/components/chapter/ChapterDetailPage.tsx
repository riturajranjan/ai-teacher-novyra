"use client";

import type { Subject, Chapter, Lesson } from "@prisma/client";

import DashboardLayout from "@/components/layout/DashboardLayout";

import DesktopChapterDetail from "./DesktopChapterDetail";
import MobileChapterDetail from "./MobileChapterDetail";

export type LessonWithMeta = Lesson & { isCompleted: boolean; isLocked: boolean };

export interface ContinueLesson {
  id: string;
  title: string;
  href: string;
}

export interface ChapterDetailPageProps {
  subject: Subject;
  chapter: Chapter & { lessons: LessonWithMeta[] };
  progress: number;
  continueLesson: ContinueLesson | null;
  isChapterComplete: boolean;
  estimatedRemainingMinutes: number;
}

export default function ChapterDetailPage({
  subject,
  chapter,
  progress,
  continueLesson,
  isChapterComplete,
  estimatedRemainingMinutes,
}: ChapterDetailPageProps) {
  return (
    <>
      {/* Mobile */}

      <MobileChapterDetail
        subject={subject}
        chapter={chapter}
        progress={progress}
        continueLesson={continueLesson}
        isChapterComplete={isChapterComplete}
        estimatedRemainingMinutes={estimatedRemainingMinutes}
      />

      {/* Desktop */}

      <div className="hidden lg:block">
        <DashboardLayout>
          <DesktopChapterDetail
            subject={subject}
            chapter={chapter}
            progress={progress}
            continueLesson={continueLesson}
            isChapterComplete={isChapterComplete}
            estimatedRemainingMinutes={estimatedRemainingMinutes}
          />
        </DashboardLayout>
      </div>
    </>
  );
}
