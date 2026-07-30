import "server-only";
import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { cosineSimilarity } from "./similarity";
import type { EmbeddingVector, VectorSearchFilter, VectorSearchResult, VectorStore } from "../types";

function buildWhere(filter: VectorSearchFilter): Prisma.DocumentChunkWhereInput {
  const where: Prisma.DocumentChunkWhereInput = {};
  if (filter.boardId !== undefined) where.boardId = filter.boardId;
  if (filter.classId !== undefined) where.classId = filter.classId;
  if (filter.subjectId !== undefined) where.subjectId = filter.subjectId;
  if (filter.chapterId !== undefined) where.chapterId = filter.chapterId;
  if (filter.lessonId !== undefined) where.lessonId = filter.lessonId;
  return where;
}

/**
 * The default VectorStore: filters candidate chunks with a plain SQL WHERE
 * (via Prisma) on the denormalized board/class/subject/chapter/lesson
 * columns, then ranks by cosine similarity in application code — there's no
 * pgvector extension involved. This scales fine at foundation size; a real
 * deployment with a large corpus should swap in a PineconeVectorStore or
 * QdrantVectorStore (or add a pgvector index) once ranking a full table
 * scan in JS becomes the bottleneck. Nothing above this layer
 * (RetrievalService) needs to change when that swap happens.
 */
export class PrismaVectorStore implements VectorStore {
  readonly name = "prisma";

  async search(embedding: EmbeddingVector, filter: VectorSearchFilter, topK: number): Promise<VectorSearchResult[]> {
    const candidates = await prisma.documentChunk.findMany({
      where: buildWhere(filter),
      select: {
        id: true,
        documentId: true,
        content: true,
        source: true,
        pageNumber: true,
        embedding: true,
        boardId: true,
        classId: true,
        subjectId: true,
        chapterId: true,
        lessonId: true,
      },
    });

    return candidates
      .map((chunk) => ({
        chunkId: chunk.id,
        documentId: chunk.documentId,
        content: chunk.content,
        score: cosineSimilarity(embedding, chunk.embedding),
        metadata: {
          source: chunk.source,
          pageNumber: chunk.pageNumber ?? undefined,
          boardId: chunk.boardId ?? undefined,
          classId: chunk.classId ?? undefined,
          subjectId: chunk.subjectId ?? undefined,
          chapterId: chunk.chapterId ?? undefined,
          lessonId: chunk.lessonId ?? undefined,
        },
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }
}
