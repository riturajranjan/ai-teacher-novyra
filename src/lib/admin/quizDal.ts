import "server-only";
import { cache } from "react";
import type { ContentStatus } from "@prisma/client";
import type { z } from "zod";

import { prisma } from "@/lib/prisma";
import type { createQuizSchema, updateQuizSchema } from "@/lib/validation/admin/quiz";
import type { DeleteResult } from "./boardDal";

type QuizInput = z.infer<typeof createQuizSchema>;

export const listQuizzes = cache(async (lessonId?: string) => {
  return prisma.quiz.findMany({
    where: lessonId ? { lessonId } : undefined,
    orderBy: { createdAt: "desc" },
    include: { lesson: { select: { title: true } }, _count: { select: { questions: true, attempts: true } } },
  });
});

export const getQuizById = cache(async (id: string) => {
  return prisma.quiz.findUnique({
    where: { id },
    include: {
      questions: { orderBy: { order: "asc" }, include: { options: { orderBy: { order: "asc" } } } },
    },
  });
});

export async function createQuiz(input: QuizInput, updatedById: string) {
  return prisma.quiz.create({
    data: {
      lessonId: input.lessonId,
      title: input.title,
      difficulty: input.difficulty,
      timeLimitSeconds: input.timeLimitSeconds ?? null,
      updatedById,
      questions: {
        create: input.questions.map((question) => ({
          order: question.order,
          prompt: question.prompt,
          explanation: question.explanation ?? null,
          aiHint: question.aiHint ?? null,
          topic: question.topic ?? null,
          marks: question.marks,
          timeLimitSeconds: question.timeLimitSeconds ?? null,
          updatedById,
          options: {
            create: question.options.map((option) => ({
              order: option.order,
              text: option.text,
              isCorrect: option.isCorrect,
            })),
          },
        })),
      },
    },
    include: { questions: { include: { options: true } } },
  });
}

export type UpdateQuizResult =
  { ok: true; quiz: NonNullable<Awaited<ReturnType<typeof getQuizById>>> } | { ok: false; reason: string };

/**
 * Diffs the submitted question/option set against what's stored: existing
 * rows (identified by id) are updated in place, id-less rows are created,
 * and rows no longer present are deleted -- except a question that already
 * has a real QuestionAttempt response recorded, which blocks the whole
 * update rather than silently destroying grading history. Options don't get
 * this guard: QuestionResponse.selectedOptionId is onDelete:SetNull, so
 * deleting an option only loses which option a past response pointed at,
 * never the response itself.
 */
export async function updateQuiz(
  id: string,
  input: z.infer<typeof updateQuizSchema>,
  updatedById: string,
): Promise<UpdateQuizResult> {
  const existing = await prisma.quiz.findUnique({
    where: { id },
    select: { version: true, questions: { select: { id: true } } },
  });
  if (!existing) return { ok: false, reason: "Quiz not found." };

  const existingQuestionIds = new Set(existing.questions.map((question) => question.id));
  const keptQuestionIds = new Set(
    input.questions.filter((question) => question.id).map((question) => question.id as string),
  );
  const questionIdsToDelete = [...existingQuestionIds].filter((questionId) => !keptQuestionIds.has(questionId));

  if (questionIdsToDelete.length > 0) {
    const responseCount = await prisma.questionResponse.count({ where: { questionId: { in: questionIdsToDelete } } });
    if (responseCount > 0) {
      return {
        ok: false,
        reason: "Some removed questions already have student responses recorded and can't be deleted.",
      };
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.quiz.update({
      where: { id },
      data: {
        title: input.title,
        difficulty: input.difficulty,
        timeLimitSeconds: input.timeLimitSeconds ?? null,
        version: existing.version + 1,
        updatedById,
      },
    });

    if (questionIdsToDelete.length > 0) {
      await tx.question.deleteMany({ where: { id: { in: questionIdsToDelete } } });
    }

    for (const question of input.questions) {
      const questionData = {
        order: question.order,
        prompt: question.prompt,
        explanation: question.explanation ?? null,
        aiHint: question.aiHint ?? null,
        topic: question.topic ?? null,
        marks: question.marks,
        timeLimitSeconds: question.timeLimitSeconds ?? null,
        updatedById,
      };

      if (question.id) {
        await tx.question.update({ where: { id: question.id }, data: questionData });

        const existingOptions = await tx.questionOption.findMany({
          where: { questionId: question.id },
          select: { id: true },
        });
        const keptOptionIds = new Set(
          question.options.filter((option) => option.id).map((option) => option.id as string),
        );
        const optionIdsToDelete = existingOptions
          .map((option) => option.id)
          .filter((optionId) => !keptOptionIds.has(optionId));
        if (optionIdsToDelete.length > 0) {
          await tx.questionOption.deleteMany({ where: { id: { in: optionIdsToDelete } } });
        }

        for (const option of question.options) {
          const optionData = { order: option.order, text: option.text, isCorrect: option.isCorrect };
          if (option.id) {
            await tx.questionOption.update({ where: { id: option.id }, data: optionData });
          } else {
            await tx.questionOption.create({ data: { ...optionData, questionId: question.id } });
          }
        }
      } else {
        await tx.question.create({
          data: {
            ...questionData,
            quizId: id,
            options: {
              create: question.options.map((option) => ({
                order: option.order,
                text: option.text,
                isCorrect: option.isCorrect,
              })),
            },
          },
        });
      }
    }
  });

  const quiz = await getQuizById(id);
  return quiz ? { ok: true, quiz } : { ok: false, reason: "Quiz not found after update." };
}

export async function setQuizStatus(id: string, status: ContentStatus, updatedById: string) {
  const existing = await prisma.quiz.findUnique({ where: { id }, select: { version: true } });
  if (!existing) return null;

  return prisma.quiz.update({
    where: { id },
    data: { status, version: existing.version + 1, updatedById },
  });
}

export async function deleteQuiz(id: string): Promise<DeleteResult> {
  const attemptCount = await prisma.quizAttempt.count({ where: { quizId: id } });
  if (attemptCount > 0) {
    return { ok: false, reason: "Students have attempted this quiz; it can't be deleted." };
  }

  await prisma.quiz.delete({ where: { id } });
  return { ok: true };
}
