import type { EmbeddingProvider, EmbeddingVector } from "../types";

const DIMENSIONS = 256;

/** djb2 — a small, deterministic, dependency-free string hash. Same token always maps to the same bucket, in this process or any other. */
function hashToken(token: string): number {
  let hash = 5381;
  for (let i = 0; i < token.length; i++) {
    hash = (hash * 33) ^ token.charCodeAt(i);
  }
  return Math.abs(hash);
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 0);
}

function l2Normalize(vector: number[]): number[] {
  const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  if (magnitude === 0) return vector;
  return vector.map((value) => value / magnitude);
}

/**
 * A real, functional, dependency-free "local embedding model": a hashing-
 * trick bag-of-words vector (term counts bucketed into a fixed 256
 * dimensions, then L2-normalized so cosine similarity behaves sensibly).
 * It has none of a real embedding model's semantic understanding — it
 * matches on shared vocabulary, not meaning — but it's deterministic, needs
 * no API key or network call, and is exactly what "Local embedding models"
 * in the RAG spec calls for: usable in dev/test today, swappable for a real
 * local model (e.g. a sentence-transformers ONNX model) later without
 * touching any caller, since both are just an EmbeddingProvider.
 */
export class LocalEmbeddingProvider implements EmbeddingProvider {
  readonly name = "local" as const;
  readonly dimensions = DIMENSIONS;

  async embed(texts: string[]): Promise<EmbeddingVector[]> {
    return texts.map((text) => this.embedOne(text));
  }

  private embedOne(text: string): EmbeddingVector {
    const vector = new Array(DIMENSIONS).fill(0);
    for (const token of tokenize(text)) {
      vector[hashToken(token) % DIMENSIONS] += 1;
    }
    return l2Normalize(vector);
  }
}
