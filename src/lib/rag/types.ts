import type { DocumentSourceType } from "@prisma/client";

/** Board/Class/Subject/Chapter/Lesson tagging — plain scalars, never a guarantee the referenced row still exists (see schema.prisma comment on Document/DocumentChunk). */
export interface ContentMetadata {
  boardId?: string;
  classId?: number;
  subjectId?: number;
  chapterId?: string;
  lessonId?: string;
}

/** One structural unit extracted from a source file, before chunking — a markdown section, a PDF page, or (for plain text) the whole document. */
export interface ExtractedBlock {
  heading?: string;
  text: string;
  pageNumber?: number;
}

/** One non-overlapping slice ready to persist as a DocumentChunk row (minus the embedding, added afterward). */
export interface TextChunk {
  content: string;
  heading?: string;
  pageNumber?: number;
}

export interface ChunkingOptions {
  /** Soft cap on characters per chunk; a single paragraph longer than this is hard-split on whitespace, never overlapped. */
  maxChunkSize?: number;
}

export interface IngestDocumentInput {
  title: string;
  sourceType: DocumentSourceType;
  buffer: Buffer;
  metadata?: ContentMetadata;
  chunking?: ChunkingOptions;
}

export interface IngestDocumentResult {
  documentId: string;
  chunkCount: number;
}

/** A dense embedding vector — length is provider-specific (e.g. 256 for LocalEmbeddingProvider, 1536 for OpenAI text-embedding-3-small). */
export type EmbeddingVector = number[];

export type EmbeddingProviderName = "local" | "openai" | "voyage" | "gemini";

/**
 * Provider-agnostic embedding contract, mirroring src/lib/ai/types.ts's
 * AIProvider — every concrete provider (LocalEmbeddingProvider today;
 * OpenAI/Voyage/Gemini stubbed for later) implements this same interface, so
 * nothing above the embeddings/ layer branches on which provider is active.
 */
export interface EmbeddingProvider {
  readonly name: EmbeddingProviderName;
  /** The dimensionality of vectors this provider returns — VectorStore implementations may use this to validate stored embeddings. */
  readonly dimensions: number;
  embed(texts: string[]): Promise<EmbeddingVector[]>;
}

export type VectorStoreName = "prisma" | "pinecone" | "qdrant";

export interface VectorSearchFilter extends ContentMetadata {}

export interface VectorSearchResult {
  chunkId: string;
  documentId: string;
  content: string;
  score: number;
  metadata: ContentMetadata & { source: string; pageNumber?: number };
}

/**
 * Provider-agnostic vector search contract. PrismaVectorStore (cosine
 * similarity over DocumentChunk.embedding) is the only real implementation
 * today; Pinecone/Qdrant are stubbed — nothing above this layer
 * (RetrievalService) ever branches on which backend is active.
 */
export interface VectorStore {
  readonly name: string;
  search(embedding: EmbeddingVector, filter: VectorSearchFilter, topK: number): Promise<VectorSearchResult[]>;
}

/** Where a retrieved chunk came from — enough for the AI Teacher to say "according to <source>, page <n>". */
export interface Citation {
  documentId: string;
  chunkId: string;
  source: string;
  pageNumber?: number;
}

export interface RetrievedChunk {
  content: string;
  score: number;
  citation: Citation;
}

export interface RetrievalQuery extends ContentMetadata {
  question: string;
  topK?: number;
}
