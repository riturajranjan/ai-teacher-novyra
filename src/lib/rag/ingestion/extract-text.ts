import "server-only";
import type { DocumentSourceType } from "@prisma/client";
import pdfParse from "pdf-parse";

import type { ExtractedBlock } from "../types";

/** Minimal shape of the object pdf-parse's pagerender callback receives — the package ships no usable TypeScript types for it. */
interface PdfPageData {
  getTextContent(): Promise<{ items: { str: string }[] }>;
}

export async function extractText(buffer: Buffer, sourceType: DocumentSourceType): Promise<ExtractedBlock[]> {
  switch (sourceType) {
    case "PDF":
      return extractFromPdf(buffer);
    case "MARKDOWN":
      return extractFromMarkdown(buffer.toString("utf-8"));
    case "TEXT":
      return extractFromPlainText(buffer.toString("utf-8"));
    case "DOCX":
      throw new Error("DOCX ingestion is not implemented yet.");
  }
}

/** One block per page, so citations can point at a page number — pdf-parse only exposes this via a custom pagerender callback, not its default concatenated `.text`. */
async function extractFromPdf(buffer: Buffer): Promise<ExtractedBlock[]> {
  const pages: string[] = [];

  await pdfParse(buffer, {
    pagerender: async (pageData: PdfPageData) => {
      const textContent = await pageData.getTextContent();
      const text = textContent.items.map((item) => item.str).join(" ");
      pages.push(text);
      return text;
    },
  });

  return pages
    .map((text, index) => ({ text: text.trim(), pageNumber: index + 1 }))
    .filter((block) => block.text.length > 0);
}

/** One block per heading section (content before the first heading, if any, becomes a headingless block) — preserves the document's section structure for citations. */
function extractFromMarkdown(text: string): ExtractedBlock[] {
  const lines = text.split("\n");
  const blocks: ExtractedBlock[] = [];
  let currentHeading: string | undefined;
  let currentLines: string[] = [];

  const flush = () => {
    const content = currentLines.join("\n").trim();
    if (content.length > 0) blocks.push({ heading: currentHeading, text: content });
    currentLines = [];
  };

  for (const line of lines) {
    const headingMatch = /^(#{1,6})\s+(.*)$/.exec(line);
    if (headingMatch) {
      flush();
      currentHeading = headingMatch[2]?.trim();
      continue;
    }
    currentLines.push(line);
  }
  flush();

  return blocks;
}

function extractFromPlainText(text: string): ExtractedBlock[] {
  const trimmed = text.trim();
  return trimmed.length > 0 ? [{ text: trimmed }] : [];
}
