import "server-only";

import { extractText } from "./extract-text";
import { chunkBlocks } from "./chunk-text";
import { createDocumentWithChunks } from "./ingestion-dal";
import { getEmbeddingProvider } from "../embeddings/embedding-provider";
import type { IngestDocumentInput, IngestDocumentResult } from "../types";

/**
 * The ingestion pipeline: extract -> chunk -> embed -> persist. This is the
 * only place those four steps are composed — callers (a future admin tool,
 * a seed script) never touch extract-text/chunk-text/EmbeddingService/the
 * Prisma DAL directly.
 */
export async function ingestDocument(input: IngestDocumentInput): Promise<IngestDocumentResult> {
  const blocks = await extractText(input.buffer, input.sourceType);
  const chunks = chunkBlocks(blocks, input.chunking);

  if (chunks.length === 0) {
    throw new Error("No extractable text found in this document.");
  }

  const embeddingProvider = getEmbeddingProvider();
  const embeddings = await embeddingProvider.embed(chunks.map((chunk) => chunk.content));

  const document = await createDocumentWithChunks({
    title: input.title,
    sourceType: input.sourceType,
    metadata: input.metadata,
    chunks: chunks.map((chunk, index) => ({ ...chunk, embedding: embeddings[index] })),
  });

  return { documentId: document.id, chunkCount: document.chunks.length };
}
