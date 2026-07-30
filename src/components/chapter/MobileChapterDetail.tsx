"use client";

import LearningTabs from "./LearningTabs";
import LearningCanvas from "./LearningCanvas";
import ChapterHero from "./ChapterHero";
import ChapterContinueBar from "./ChapterContinueBar";
import LessonCardsGrid from "./LessonCardsGrid";
import { MobileHeader } from "../dashboard/mobile";
import BottomNavigation from "../dashboard/mobile/BottomNavigation";
import type { ChapterDetailPageProps } from "./ChapterDetailPage";

export default function MobileChapterDetail({
  subject,
  chapter,
  progress,
  continueLesson,
  isChapterComplete,
  estimatedRemainingMinutes,
}: ChapterDetailPageProps) {
  return (
    <>
      <MobileHeader />
      <div className="lg:hidden">
        <main className="px-margin-mobile pt-20 pb-56 space-y-6">
          {/* Hero */}

          <ChapterHero
            subjectTitle={subject.title}
            chapterTitle={chapter.title}
            chapterOrder={chapter.order}
            progress={progress}
            estimatedRemainingMinutes={estimatedRemainingMinutes}
          />

          {/* Continue */}

          <ChapterContinueBar
            continueLesson={continueLesson}
            isChapterComplete={isChapterComplete}
            lessonCount={chapter.lessons.length}
          />

          {/* Tabs */}

          <LearningTabs />

          {/* Interactive Canvas */}

          <LearningCanvas />

          {/* Lesson Cards */}

          <LessonCardsGrid subjectId={subject.id} chapterId={chapter.id} lessons={chapter.lessons} />
        </main>
      </div>
      <BottomNavigation />
    </>
  );
}
