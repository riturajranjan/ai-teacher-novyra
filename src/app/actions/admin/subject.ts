"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/rbac";
import { createSubjectSchema, updateSubjectSchema } from "@/lib/validation/admin/subject";
import { createSubject, updateSubject, deleteSubject } from "@/lib/admin/subjectDal";
import type { AdminActionState } from "./board";

export async function createSubjectAction(input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = createSubjectSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  try {
    await createSubject(parsed.data, admin.id);
  } catch {
    return { error: "A subject with that id already exists." };
  }

  revalidatePath("/admin/subjects");
  return { success: true };
}

export async function updateSubjectAction(id: number, input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = updateSubjectSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const result = await updateSubject(id, parsed.data, admin.id);
  if (!result) return { error: "Subject not found." };

  revalidatePath("/admin/subjects");
  revalidatePath(`/admin/subjects/${id}/edit`);
  return { success: true };
}

export async function deleteSubjectAction(id: number): Promise<AdminActionState> {
  await requireAdmin();

  const result = await deleteSubject(id);
  if (!result.ok) return { error: result.reason };

  revalidatePath("/admin/subjects");
  return { success: true };
}
