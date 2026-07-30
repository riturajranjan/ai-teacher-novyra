"use client";

import type { LessonDetail } from "@/lib/dal";
import type { LessonNavigation } from "@/lib/contentDal";
import type { LessonQuizSummary } from "@/lib/quizDal";
import type { ChatMessageView } from "@/hooks/useAITeacherChat";

import { MobileHeader } from "../dashboard/mobile";
import BottomNavigation from "../dashboard/mobile/BottomNavigation";
import LessonBreadcrumb from "./LessonBreadcrumb";
import LessonContentCard from "./LessonContentCard";
import LessonQuizList from "./LessonQuizList";
import AITeacherMobileSheet from "./AITeacherMobileSheet";
import LessonNavigationBar from "./LessonNavigationBar";

interface MobileLessonDetailProps {
  lesson: LessonDetail;
  chapterProgress: number;
  navigation: LessonNavigation;
  isCompleted: boolean;
  quizzes: LessonQuizSummary[];
  subjectId: number;
  initialChatMessages: ChatMessageView[];
}

export default function MobileLessonDetail({
  lesson,
  chapterProgress,
  navigation,
  isCompleted,
  quizzes,
  subjectId,
  initialChatMessages,
}: MobileLessonDetailProps) {
  return (
    <>
      <MobileHeader />
      <div className="lg:hidden">
        <main className="px-margin-mobile pt-20 pb-28 space-y-6">
          <LessonBreadcrumb lesson={lesson} />
          <LessonContentCard lesson={lesson} chapterProgress={chapterProgress} />
          <LessonQuizList quizzes={quizzes} />
          <LessonNavigationBar lessonId={lesson.id} isCompleted={isCompleted} navigation={navigation} />
        </main>
        <AITeacherMobileSheet
          subjectId={subjectId}
          chapterId={lesson.chapterId}
          lessonId={lesson.id}
          initialMessages={initialChatMessages}
        />
      </div>
      <BottomNavigation />
    </>
  );
}
