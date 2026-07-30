import "server-only";
import type { DocumentSourceType } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import type { ContentMetadata, TextChunk } from "../types";

export async function createDocumentWithChunks(input: {
  title: string;
  sourceType: DocumentSourceType;
  metadata?: ContentMetadata;
  chunks: (TextChunk & { embedding: number[] })[];
}) {
  const { title, sourceType, metadata, chunks } = input;

  return prisma.document.create({
    data: {
      title,
      sourceType,
      boardId: metadata?.boardId,
      classId: metadata?.classId,
      subjectId: metadata?.subjectId,
      chapterId: metadata?.chapterId,
      lessonId: metadata?.lessonId,
      chunks: {
        create: chunks.map((chunk, index) => ({
          chunkIndex: index,
          content: chunk.content,
          source: title,
          pageNumber: chunk.pageNumber,
          boardId: metadata?.boardId,
          classId: metadata?.classId,
          subjectId: metadata?.subjectId,
          chapterId: metadata?.chapterId,
          lessonId: metadata?.lessonId,
          embedding: chunk.embedding,
        })),
      },
    },
    include: { chunks: true },
  });
}
