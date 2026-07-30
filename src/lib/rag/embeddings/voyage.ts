import type { EmbeddingProvider, EmbeddingVector } from "../types";

/**
 * Structural placeholder only — see openai.ts for the rationale. Only
 * reachable via an explicit getEmbeddingProvider("voyage") request.
 */
export class VoyageEmbeddingProvider implements EmbeddingProvider {
  readonly name = "voyage" as const;
  readonly dimensions = 1024;

  constructor(private readonly apiKey: string) {}

  async embed(texts: string[]): Promise<EmbeddingVector[]> {
    void this.apiKey;
    void texts;
    throw new Error("Voyage AI embedding provider is not implemented yet.");
  }
}
