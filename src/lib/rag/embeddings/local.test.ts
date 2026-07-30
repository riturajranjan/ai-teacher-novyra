import { describe, it, expect } from "vitest";

import { LocalEmbeddingProvider } from "./local";

describe("LocalEmbeddingProvider", () => {
  it("returns one vector per input text, each with the declared dimensionality", async () => {
    const provider = new LocalEmbeddingProvider();
    const vectors = await provider.embed(["photosynthesis converts light", "Newton's first law of motion"]);

    expect(vectors).toHaveLength(2);
    for (const vector of vectors) expect(vector).toHaveLength(provider.dimensions);
  });

  it("is deterministic — the same text always produces the same vector", async () => {
    const provider = new LocalEmbeddingProvider();
    const [first] = await provider.embed(["the mitochondria is the powerhouse of the cell"]);
    const [second] = await provider.embed(["the mitochondria is the powerhouse of the cell"]);

    expect(first).toEqual(second);
  });

  it("produces a higher cosine similarity for texts sharing vocabulary than for unrelated texts", async () => {
    const provider = new LocalEmbeddingProvider();
    const [inertia1, inertia2, unrelated] = await provider.embed([
      "an object at rest stays at rest unless acted on by a force",
      "an object in motion stays in motion unless acted on by a force",
      "the mitochondria is the powerhouse of the cell",
    ]);

    const cosine = (a: number[], b: number[]) => a.reduce((sum, value, index) => sum + value * b[index], 0);

    expect(cosine(inertia1, inertia2)).toBeGreaterThan(cosine(inertia1, unrelated));
  });

  it("returns a zero vector for empty input rather than throwing", async () => {
    const provider = new LocalEmbeddingProvider();
    const [vector] = await provider.embed([""]);

    expect(vector.every((value) => value === 0)).toBe(true);
  });
});
