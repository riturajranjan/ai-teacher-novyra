import "server-only";
import { cache } from "react";
import type { Role } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export const listUsers = cache(async () => {
  return prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
});

export async function updateUserRole(userId: string, role: Role) {
  return prisma.user.update({ where: { id: userId }, data: { role } });
}
