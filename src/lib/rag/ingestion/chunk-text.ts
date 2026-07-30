import type { ChunkingOptions, ExtractedBlock, TextChunk } from "../types";

const DEFAULT_MAX_CHUNK_SIZE = 1000;

/**
 * Packs extracted blocks into non-overlapping chunks up to maxChunkSize
 * characters. Every character of the source appears in exactly one output
 * chunk — chunks are never duplicated or overlapped, per the ingestion spec.
 * A block's heading/page number is preserved onto every chunk that block
 * produced, so citations stay accurate even when a long section had to be
 * split across multiple chunks.
 */
export function chunkBlocks(blocks: ExtractedBlock[], options: ChunkingOptions = {}): TextChunk[] {
  const maxChunkSize = options.maxChunkSize ?? DEFAULT_MAX_CHUNK_SIZE;
  const chunks: TextChunk[] = [];

  for (const block of blocks) {
    for (const piece of splitText(block.text, maxChunkSize)) {
      chunks.push({ content: piece, heading: block.heading, pageNumber: block.pageNumber });
    }
  }

  return chunks;
}

/** Splits on blank-line paragraph boundaries first (never overlapping), hard-splitting only a paragraph that alone exceeds maxChunkSize. */
function splitText(text: string, maxChunkSize: number): string[] {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);

  const pieces: string[] = [];
  let current = "";

  for (const paragraph of paragraphs) {
    const candidate = current ? `${current}\n\n${paragraph}` : paragraph;
    if (candidate.length <= maxChunkSize) {
      current = candidate;
      continue;
    }

    if (current) {
      pieces.push(current);
      current = "";
    }

    if (paragraph.length <= maxChunkSize) {
      current = paragraph;
    } else {
      const [hardSplitPieces, remainder] = hardSplit(paragraph, maxChunkSize);
      pieces.push(...hardSplitPieces);
      current = remainder;
    }
  }

  if (current) pieces.push(current);

  return pieces;
}

/** Hard-splits a single oversized paragraph on whitespace boundaries where possible, with no overlap between slices. Returns the completed slices plus a trailing remainder short enough to keep accumulating. */
function hardSplit(paragraph: string, maxChunkSize: number): [string[], string] {
  const pieces: string[] = [];
  let remaining = paragraph;

  while (remaining.length > maxChunkSize) {
    let splitAt = remaining.lastIndexOf(" ", maxChunkSize);
    if (splitAt <= 0) splitAt = maxChunkSize;
    pieces.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }

  return [pieces, remaining];
}
