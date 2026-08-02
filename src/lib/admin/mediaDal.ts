import "server-only";
import { cache } from "react";
import type { MediaProvider } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export const listMedia = cache(async () => {
  return prisma.media.findMany({ orderBy: { createdAt: "desc" } });
});

export const getMediaById = cache(async (id: string) => {
  return prisma.media.findUnique({ where: { id } });
});

export interface CreateMediaInput {
  provider: MediaProvider;
  key: string;
  url: string;
  mimeType: string;
  size: number;
  width?: number | null;
  height?: number | null;
  uploadedById: string;
}

export async function createMediaRecord(input: CreateMediaInput) {
  return prisma.media.create({ data: input });
}

export async function deleteMediaRecord(id: string) {
  await prisma.media.delete({ where: { id } });
}
