"use client";

import type { LessonDetail } from "@/lib/dal";
import type { LessonNavigation } from "@/lib/contentDal";
import type { LessonQuizSummary } from "@/lib/quizDal";
import type { ChatMessageView } from "@/hooks/useAITeacherChat";

import DashboardLayout from "@/components/layout/DashboardLayout";

import DesktopLessonDetail from "./DesktopLessonDetail";
import MobileLessonDetail from "./MobileLessonDetail";

interface LessonDetailPageProps {
  lesson: LessonDetail;
  chapterProgress: number;
  navigation: LessonNavigation;
  isCompleted: boolean;
  quizzes: LessonQuizSummary[];
  subjectId: number;
  initialChatMessages: ChatMessageView[];
}

export default function LessonDetailPage({
  lesson,
  chapterProgress,
  navigation,
  isCompleted,
  quizzes,
  subjectId,
  initialChatMessages,
}: LessonDetailPageProps) {
  return (
    <>
      {/* Mobile */}

      <MobileLessonDetail
        lesson={lesson}
        chapterProgress={chapterProgress}
        navigation={navigation}
        isCompleted={isCompleted}
        quizzes={quizzes}
        subjectId={subjectId}
        initialChatMessages={initialChatMessages}
      />

      {/* Desktop */}

      <div className="hidden lg:block">
        <DashboardLayout>
          <DesktopLessonDetail
            lesson={lesson}
            chapterProgress={chapterProgress}
            navigation={navigation}
            isCompleted={isCompleted}
            quizzes={quizzes}
            subjectId={subjectId}
            initialChatMessages={initialChatMessages}
          />
        </DashboardLayout>
      </div>
    </>
  );
}
