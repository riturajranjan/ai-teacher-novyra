"use server";

import { revalidatePath } from "next/cache";

import { requireSuperAdmin } from "@/lib/rbac";
import { updateUserRoleSchema } from "@/lib/validation/admin/user";
import { updateUserRole } from "@/lib/admin/userDal";
import type { AdminActionState } from "./board";

/** Role assignment is Super-Admin-only (tighter than the CONTENT_ADMIN-allowed rest of the CMS) since it controls who gets admin access at all. */
export async function updateUserRoleAction(input: unknown): Promise<AdminActionState> {
  const admin = await requireSuperAdmin();

  const parsed = updateUserRoleSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  if (parsed.data.userId === admin.id && parsed.data.role !== "SUPER_ADMIN") {
    return { error: "You can't demote your own account." };
  }

  await updateUserRole(parsed.data.userId, parsed.data.role);

  revalidatePath("/admin/users");
  return { success: true };
}
