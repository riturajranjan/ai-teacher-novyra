import "server-only";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/dal";

const WINDOW_MS = 60 * 60 * 1000;
const LIMIT = 30;

/**
 * Per-user sliding-window cap on AI Teacher requests: a soft cost control,
 * not a hard security boundary, so the count-then-insert below is allowed to
 * race under heavy concurrency rather than needing a Postgres advisory lock.
 * Re-derives the current user internally rather than trusting a passed-in
 * id — same convention as every function in chatDal.ts.
 */
export async function checkAndRecordRateLimit(): Promise<{ allowed: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { allowed: false };

  const windowStart = new Date(Date.now() - WINDOW_MS);
  const count = await prisma.aiRateLimitHit.count({
    where: { userId: user.id, createdAt: { gte: windowStart } },
  });
  if (count >= LIMIT) return { allowed: false };

  await prisma.aiRateLimitHit.create({ data: { userId: user.id } });
  return { allowed: true };
}
