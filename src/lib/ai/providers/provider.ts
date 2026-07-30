import "server-only";

import type { AIProvider, AIProviderName } from "../types";
import { AnthropicProvider } from "./anthropic";
import { OpenAIProvider } from "./openai";
import { GeminiProvider } from "./gemini";
import { MockAIProvider } from "./mock";

/**
 * The one place that knows which concrete provider is active. Swapping or
 * adding a provider means adding a branch here — nothing else in the app
 * imports a concrete provider class directly.
 *
 * OpenAI and Gemini are wired into the registry but not yet backed by a real
 * SDK call (see providers/openai.ts, providers/gemini.ts) — they must be
 * requested explicitly by name. Auto-detection from environment variables
 * only ever resolves to a provider that's actually implemented (Anthropic),
 * falling back to the mock, so a stray OPENAI_API_KEY/GEMINI_API_KEY in the
 * environment can never silently route real traffic to a stub.
 */
export function getAIProvider(preferred?: AIProviderName): AIProvider {
  const name = preferred ?? inferProviderFromEnv();

  switch (name) {
    case "anthropic": {
      const apiKey = process.env.ANTHROPIC_API_KEY;
      if (apiKey) return new AnthropicProvider(apiKey);
      break;
    }
    case "openai": {
      const apiKey = process.env.OPENAI_API_KEY;
      if (apiKey) return new OpenAIProvider(apiKey);
      break;
    }
    case "gemini": {
      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey) return new GeminiProvider(apiKey);
      break;
    }
  }

  return new MockAIProvider();
}

function inferProviderFromEnv(): AIProviderName {
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return "mock";
}
