import { describe, it, expect } from "vitest";

import { chunkBlocks } from "./chunk-text";

describe("chunkBlocks", () => {
  it("keeps a short block as a single chunk", () => {
    const chunks = chunkBlocks([{ text: "A single short paragraph." }]);
    expect(chunks).toEqual([{ content: "A single short paragraph.", heading: undefined, pageNumber: undefined }]);
  });

  it("packs multiple short paragraphs from one block into a single chunk", () => {
    const chunks = chunkBlocks([{ text: "First paragraph.\n\nSecond paragraph." }], { maxChunkSize: 1000 });
    expect(chunks).toHaveLength(1);
    expect(chunks[0].content).toBe("First paragraph.\n\nSecond paragraph.");
  });

  it("splits into multiple chunks once packed paragraphs would exceed maxChunkSize — never overlapping", () => {
    const paragraphA = "a".repeat(50);
    const paragraphB = "b".repeat(50);
    const chunks = chunkBlocks([{ text: `${paragraphA}\n\n${paragraphB}` }], { maxChunkSize: 60 });

    expect(chunks).toHaveLength(2);
    expect(chunks[0].content).toBe(paragraphA);
    expect(chunks[1].content).toBe(paragraphB);

    // No character of the source appears in more than one chunk.
    const combined = chunks.map((c) => c.content).join("");
    expect(combined).toBe(`${paragraphA}${paragraphB}`);
  });

  it("hard-splits a single paragraph that alone exceeds maxChunkSize, on a whitespace boundary, without overlap", () => {
    const words = Array.from({ length: 30 }, (_, i) => `word${i}`).join(" ");
    const chunks = chunkBlocks([{ text: words }], { maxChunkSize: 50 });

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) expect(chunk.content.length).toBeLessThanOrEqual(50);

    // Reassembling every chunk (with single spaces where they were split) recovers the source with nothing dropped or duplicated.
    const recombined = chunks.map((c) => c.content).join(" ");
    expect(recombined.replace(/\s+/g, " ")).toBe(words);
  });

  it("preserves each block's heading and page number onto every chunk that block produced", () => {
    const chunks = chunkBlocks([
      { text: "Section content.", heading: "Introduction", pageNumber: 3 },
      { text: "Other section.", heading: "Chapter 2", pageNumber: 7 },
    ]);

    expect(chunks).toEqual([
      { content: "Section content.", heading: "Introduction", pageNumber: 3 },
      { content: "Other section.", heading: "Chapter 2", pageNumber: 7 },
    ]);
  });

  it("drops empty/whitespace-only blocks rather than emitting an empty chunk", () => {
    const chunks = chunkBlocks([{ text: "   " }, { text: "Real content." }]);
    expect(chunks).toEqual([{ content: "Real content.", heading: undefined, pageNumber: undefined }]);
  });

  it("uses the default max chunk size (1000) when none is configured", () => {
    const longText = "word ".repeat(400); // ~2000 chars
    const chunks = chunkBlocks([{ text: longText }]);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) expect(chunk.content.length).toBeLessThanOrEqual(1000);
  });
});
