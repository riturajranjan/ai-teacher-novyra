import type { EmbeddingVector, VectorSearchFilter, VectorSearchResult, VectorStore } from "../types";

/**
 * Structural placeholder only — see pinecone.ts for the rationale. Only
 * reachable via an explicit getVectorStore("qdrant") request.
 */
export class QdrantVectorStore implements VectorStore {
  readonly name = "qdrant";

  constructor(private readonly url: string) {}

  async search(embedding: EmbeddingVector, filter: VectorSearchFilter, topK: number): Promise<VectorSearchResult[]> {
    void this.url;
    void embedding;
    void filter;
    void topK;
    throw new Error("Qdrant vector store is not implemented yet.");
  }
}
