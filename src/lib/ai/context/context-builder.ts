import "server-only";

import { prisma } from "@/lib/prisma";
import { getCurrentUser, getLessonDetail, getOnboardingProfile } from "@/lib/dal";
import { getSubjectProgress, getSubjectDetailStats } from "@/lib/contentDal";
import { computeTopicPerformance } from "@/lib/quizScoring";
import type { ConversationContext, QuizPerformanceContext, StudyProgressContext } from "../types";

/** Real quiz history for this user on this lesson's quizzes only — never fabricated, honestly empty when nothing's been attempted. */
async function getQuizPerformanceContext(userId: string, lessonId: string): Promise<QuizPerformanceContext> {
  const [responses, attemptAgg] = await Promise.all([
    prisma.questionResponse.findMany({
      where: { quizAttempt: { userId, quiz: { lessonId } } },
      select: { isCorrect: true, question: { select: { topic: true } } },
    }),
    prisma.quizAttempt.aggregate({
      where: { userId, quiz: { lessonId } },
      _count: { id: true },
      _avg: { score: true },
    }),
  ]);

  const { weakTopics, strongTopics } = computeTopicPerformance(
    responses.map((response) => ({ topic: response.question.topic, isCorrect: response.isCorrect })),
  );

  return {
    attemptCount: attemptAgg._count.id,
    averageScore: attemptAgg._avg.score !== null ? Math.round(attemptAgg._avg.score) : null,
    weakTopics,
    strongTopics,
  };
}

/** Real subject-wide progress — the exact numbers the Dashboard/Subject page already show, reused rather than recomputed. Honestly zeroed out (never fabricated) if the subject somehow has no progress row yet. */
async function getStudyProgressContext(subjectId: number): Promise<StudyProgressContext> {
  const [progress, stats] = await Promise.all([getSubjectProgress(subjectId), getSubjectDetailStats(subjectId)]);

  return {
    subjectProgressPercent: progress?.progressPercent ?? 0,
    completedLessonCount: progress?.completedLessonCount ?? 0,
    lessonCount: progress?.lessonCount ?? 0,
    studyMinutes: stats?.studyMinutes ?? 0,
  };
}

/**
 * This is the ContextBuilder: assembles the Board/Class/Subject/Chapter/
 * Lesson/quiz-performance context an AI Teacher needs to answer in-context.
 * Plumbing only — it does not call any LLM provider; PromptBuilder turns
 * this into prompt text, and ChatService is the only caller of both.
 */
export async function buildConversationContext(
  chapterId: string,
  lessonId: string,
): Promise<ConversationContext | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const profile = await getOnboardingProfile();
  if (!profile?.board || !profile.schoolClass) return null;

  const lesson = await getLessonDetail(chapterId, lessonId);
  if (!lesson) return null;

  const [quizPerformance, studyProgress] = await Promise.all([
    getQuizPerformanceContext(user.id, lessonId),
    getStudyProgressContext(lesson.chapter.subject.id),
  ]);

  return {
    board: { id: profile.board.id, title: profile.board.title },
    schoolClass: { id: profile.schoolClass.id, title: profile.schoolClass.title },
    subject: { id: lesson.chapter.subject.id, title: lesson.chapter.subject.title },
    chapter: { id: lesson.chapter.id, title: lesson.chapter.title, description: lesson.chapter.description },
    lesson: {
      id: lesson.id,
      title: lesson.title,
      summary: lesson.summary,
      content: lesson.content,
      analogy: lesson.analogy,
      formula: lesson.formula,
      aiTeacherIntro: lesson.aiTeacherIntro,
    },
    quizPerformance,
    // Already loaded on `profile` above (getOnboardingProfile includes both
    // relations) — no extra query.
    learningStyles: profile.learningStyles.map((row) => ({
      id: row.learningStyle.id,
      title: row.learningStyle.title,
    })),
    goals: {
      dailyGoal: profile.dailyGoal
        ? { id: profile.dailyGoal.id, title: profile.dailyGoal.title, duration: profile.dailyGoal.duration }
        : null,
      targetScore: profile.targetScore
        ? { id: profile.targetScore.id, title: profile.targetScore.title, score: profile.targetScore.score }
        : null,
    },
    studyProgress,
  };
}
