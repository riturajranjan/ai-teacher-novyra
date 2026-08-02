"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/rbac";
import { createQuizSchema, updateQuizSchema } from "@/lib/validation/admin/quiz";
import { publishStatusSchema } from "@/lib/validation/admin/common";
import { createQuiz, updateQuiz, deleteQuiz, setQuizStatus } from "@/lib/admin/quizDal";
import type { AdminActionState } from "./board";

function revalidateQuizPaths(id: string) {
  revalidatePath("/admin/quizzes");
  revalidatePath(`/admin/quizzes/${id}/edit`);
}

export async function createQuizAction(input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = createQuizSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const quiz = await createQuiz(parsed.data, admin.id);

  revalidatePath("/admin/quizzes");
  revalidatePath(`/admin/quizzes/${quiz.id}/edit`);
  return { success: true };
}

export async function updateQuizAction(id: string, input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = updateQuizSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const result = await updateQuiz(id, parsed.data, admin.id);
  if (!result.ok) return { error: result.reason };

  revalidateQuizPaths(id);
  return { success: true };
}

export async function setQuizStatusAction(id: string, input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = publishStatusSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const result = await setQuizStatus(id, parsed.data.status, admin.id);
  if (!result) return { error: "Quiz not found." };

  revalidateQuizPaths(id);
  return { success: true };
}

export async function deleteQuizAction(id: string): Promise<AdminActionState> {
  await requireAdmin();

  const result = await deleteQuiz(id);
  if (!result.ok) return { error: result.reason };

  revalidatePath("/admin/quizzes");
  return { success: true };
}
