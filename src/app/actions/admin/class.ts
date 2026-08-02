"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/rbac";
import { createClassSchema, updateClassSchema } from "@/lib/validation/admin/class";
import { createClass, updateClass, deleteClass } from "@/lib/admin/classDal";
import type { AdminActionState } from "./board";

export async function createClassAction(input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = createClassSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  try {
    await createClass(parsed.data, admin.id);
  } catch {
    return { error: "A class with that id already exists." };
  }

  revalidatePath("/admin/classes");
  return { success: true };
}

export async function updateClassAction(id: number, input: unknown): Promise<AdminActionState> {
  const admin = await requireAdmin();

  const parsed = updateClassSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const result = await updateClass(id, parsed.data, admin.id);
  if (!result) return { error: "Class not found." };

  revalidatePath("/admin/classes");
  revalidatePath(`/admin/classes/${id}/edit`);
  return { success: true };
}

export async function deleteClassAction(id: number): Promise<AdminActionState> {
  await requireAdmin();

  const result = await deleteClass(id);
  if (!result.ok) return { error: result.reason };

  revalidatePath("/admin/classes");
  return { success: true };
}
