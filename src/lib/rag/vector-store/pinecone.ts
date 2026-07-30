import type { EmbeddingVector, VectorSearchFilter, VectorSearchResult, VectorStore } from "../types";

/**
 * Structural placeholder only — satisfies the VectorStore contract so
 * RetrievalService never needs to change when this becomes real. No
 * `@pinecone-database/pinecone` client is wired up yet; only reachable via
 * an explicit getVectorStore("pinecone") request.
 */
export class PineconeVectorStore implements VectorStore {
  readonly name = "pinecone";

  constructor(private readonly apiKey: string) {}

  async search(embedding: EmbeddingVector, filter: VectorSearchFilter, topK: number): Promise<VectorSearchResult[]> {
    void this.apiKey;
    void embedding;
    void filter;
    void topK;
    throw new Error("Pinecone vector store is not implemented yet.");
  }
}
