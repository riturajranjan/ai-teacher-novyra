import "server-only";
import { notFound, redirect } from "next/navigation";
import type { Role } from "@prisma/client";

import { getCurrentUser } from "@/lib/dal";

export type AdminUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export const ADMIN_ROLES: Role[] = ["SUPER_ADMIN", "CONTENT_ADMIN"];

/**
 * Single source of truth for "is this admin/action allowed for this role" —
 * mirrors requireUser()'s "redirect rather than return null" shape so it
 * drops into Server Components, layouts, and Server Actions the same way.
 * Unauthenticated -> /login (same as requireUser). Authenticated but wrong
 * role -> notFound(), not a 403 page: admin routes shouldn't confirm their
 * own existence to a signed-in student.
 */
export async function requireRole(roles: Role[]): Promise<AdminUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!roles.includes(user.role)) notFound();
  return user;
}

export const requireAdmin = () => requireRole(ADMIN_ROLES);
export const requireSuperAdmin = () => requireRole(["SUPER_ADMIN"]);

export function hasRole(user: { role: Role } | null | undefined, roles: Role[]): boolean {
  return Boolean(user && roles.includes(user.role));
}
