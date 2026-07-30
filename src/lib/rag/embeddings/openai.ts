import type { EmbeddingProvider, EmbeddingVector } from "../types";

/**
 * Structural placeholder only — satisfies the EmbeddingProvider contract so
 * IngestionService/RetrievalService never need to change when this becomes
 * real. No `openai` SDK call is wired up yet; only reachable via an explicit
 * getEmbeddingProvider("openai") request, never via env-var auto-detection.
 */
export class OpenAIEmbeddingProvider implements EmbeddingProvider {
  readonly name = "openai" as const;
  readonly dimensions = 1536;

  constructor(private readonly apiKey: string) {}

  async embed(texts: string[]): Promise<EmbeddingVector[]> {
    void this.apiKey;
    void texts;
    throw new Error("OpenAI embedding provider is not implemented yet.");
  }
}
