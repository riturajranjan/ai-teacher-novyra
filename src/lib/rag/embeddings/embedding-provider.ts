import "server-only";

import type { EmbeddingProvider, EmbeddingProviderName } from "../types";
import { LocalEmbeddingProvider } from "./local";
import { OpenAIEmbeddingProvider } from "./openai";
import { VoyageEmbeddingProvider } from "./voyage";
import { GeminiEmbeddingProvider } from "./gemini";

/**
 * The one place that knows which concrete embedding provider is active —
 * mirrors src/lib/ai/providers/provider.ts's getAIProvider. OpenAI/Voyage/
 * Gemini are wired into the registry but not yet backed by a real API call
 * (see their respective files); they must be requested explicitly by name.
 * Auto-detection from environment variables only ever resolves to a
 * provider that's actually implemented (local), so a stray
 * OPENAI_API_KEY/VOYAGE_API_KEY/GEMINI_API_KEY can't silently misroute
 * ingestion traffic to a stub.
 */
export function getEmbeddingProvider(preferred?: EmbeddingProviderName): EmbeddingProvider {
  const name = preferred ?? "local";

  switch (name) {
    case "openai": {
      const apiKey = process.env.OPENAI_API_KEY;
      if (apiKey) return new OpenAIEmbeddingProvider(apiKey);
      break;
    }
    case "voyage": {
      const apiKey = process.env.VOYAGE_API_KEY;
      if (apiKey) return new VoyageEmbeddingProvider(apiKey);
      break;
    }
    case "gemini": {
      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey) return new GeminiEmbeddingProvider(apiKey);
      break;
    }
  }

  return new LocalEmbeddingProvider();
}
