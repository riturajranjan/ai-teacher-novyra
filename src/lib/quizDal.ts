import "server-only";
import { cache } from "react";
import type { QuizDifficulty } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { getCurrentUser, getOnboardingProfile, getLessonDetail } from "@/lib/dal";

export interface LessonQuizSummary {
  id: string;
  title: string;
  difficulty: QuizDifficulty;
  questionCount: number;
  /** Whole-quiz countdown in seconds; null means untimed. */
  timeLimitSeconds: number | null;
  attemptCount: number;
  bestScore: number | null;
  latestScore: number | null;
  lastAttemptAt: Date | null;
  href: string;
}

/**
 * Real quizzes for one lesson plus this user's own attempt history — never
 * another user's scores. Reuses getLessonDetail (already ownership-scoped
 * and already loading `quizzes`) rather than re-querying the hierarchy;
 * cache() dedupes the call within a request when the lesson page has
 * already fetched the same lesson.
 */
export const getLessonQuizzes = cache(
  async (subjectId: number, chapterId: string, lessonId: string): Promise<LessonQuizSummary[]> => {
    const user = await getCurrentUser();
    if (!user) return [];

    const lesson = await getLessonDetail(chapterId, lessonId);
    if (!lesson || lesson.quizzes.length === 0) return [];

    const quizIds = lesson.quizzes.map((quiz) => quiz.id);
    const attempts = await prisma.quizAttempt.findMany({
      where: { userId: user.id, quizId: { in: quizIds } },
      select: { quizId: true, score: true, completedAt: true },
      orderBy: { completedAt: "asc" },
    });

    const attemptsByQuiz = new Map<string, { score: number; completedAt: Date }[]>();
    for (const attempt of attempts) {
      if (!attempt.quizId) continue;
      const list = attemptsByQuiz.get(attempt.quizId) ?? [];
      list.push({ score: attempt.score, completedAt: attempt.completedAt });
      attemptsByQuiz.set(attempt.quizId, list);
    }

    return lesson.quizzes.map((quiz) => {
      const quizAttempts = attemptsByQuiz.get(quiz.id) ?? [];
      const bestScore = quizAttempts.length > 0 ? Math.max(...quizAttempts.map((a) => a.score)) : null;
      const latest = quizAttempts[quizAttempts.length - 1] ?? null;

      return {
        id: quiz.id,
        title: quiz.title,
        difficulty: quiz.difficulty,
        questionCount: quiz.questions.length,
        timeLimitSeconds: quiz.timeLimitSeconds,
        attemptCount: quizAttempts.length,
        bestScore,
        latestScore: latest?.score ?? null,
        lastAttemptAt: latest?.completedAt ?? null,
        href: `/subject/${subjectId}/chapter/${chapterId}/lesson/${lessonId}/quiz/${quiz.id}`,
      };
    });
  },
);

/**
 * Quiz content for actually taking the quiz — deliberately its own query
 * rather than reusing getLessonDetail, because that include carries
 * QuestionOption.isCorrect (fine for server-side grading, never safe to send
 * to a Client Component). This selects only what the player may see.
 * Enforces the full ownership chain: subject selected by this user, chapter
 * belongs to that subject, lesson belongs to that chapter, quiz belongs to
 * that lesson — a mismatch anywhere resolves to null, same as an invalid id.
 */
export const getQuizForPlayer = cache(
  async (subjectId: number, chapterId: string, lessonId: string, quizId: string) => {
    const user = await getCurrentUser();
    if (!user) return null;

    const profile = await getOnboardingProfile();
    const selectedSubjectIds = profile?.subjects.map((row) => row.subject.id) ?? [];
    if (!selectedSubjectIds.includes(subjectId)) return null;

    return prisma.quiz.findFirst({
      where: {
        id: quizId,
        lessonId,
        status: "PUBLISHED",
        lesson: { chapterId, chapter: { id: chapterId, subjectId } },
      },
      select: {
        id: true,
        title: true,
        difficulty: true,
        timeLimitSeconds: true,
        lessonId: true,
        questions: {
          orderBy: { order: "asc" },
          select: {
            id: true,
            order: true,
            prompt: true,
            marks: true,
            options: {
              orderBy: { order: "asc" },
              select: { id: true, order: true, text: true },
            },
          },
        },
      },
    });
  },
);

export type QuizForPlayer = NonNullable<Awaited<ReturnType<typeof getQuizForPlayer>>>;
