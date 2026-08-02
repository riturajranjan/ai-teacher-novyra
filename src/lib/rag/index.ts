/**
 * Public surface of the RAG module. Anything outside src/lib/rag should
 * import from here rather than reaching into ingestion/, embeddings/,
 * vector-store/, or retrieval/ directly.
 */

export type {
  ContentMetadata,
  ExtractedBlock,
  TextChunk,
  ChunkingOptions,
  IngestDocumentInput,
  IngestDocumentResult,
  EmbeddingVector,
  EmbeddingProviderName,
  EmbeddingProvider,
  VectorStoreName,
  VectorSearchFilter,
  VectorSearchResult,
  VectorStore,
  Citation,
  RetrievedChunk,
  RetrievalQuery,
} from "./types";

export { ingestDocument } from "./ingestion/ingestion-service";
export { extractText } from "./ingestion/extract-text";
export { chunkBlocks } from "./ingestion/chunk-text";

export { getEmbeddingProvider } from "./embeddings/embedding-provider";

export { getVectorStore } from "./vector-store/vector-store";

export { retrieveRelevantChunks, retrieveForUser } from "./retrieval/retrieval-service";
