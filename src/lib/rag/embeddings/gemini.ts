import type { EmbeddingProvider, EmbeddingVector } from "../types";

/**
 * Structural placeholder only — see openai.ts for the rationale. Only
 * reachable via an explicit getEmbeddingProvider("gemini") request.
 */
export class GeminiEmbeddingProvider implements EmbeddingProvider {
  readonly name = "gemini" as const;
  readonly dimensions = 768;

  constructor(private readonly apiKey: string) {}

  async embed(texts: string[]): Promise<EmbeddingVector[]> {
    void this.apiKey;
    void texts;
    throw new Error("Gemini embedding provider is not implemented yet.");
  }
}
