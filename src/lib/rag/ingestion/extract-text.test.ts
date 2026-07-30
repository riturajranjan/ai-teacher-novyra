import { describe, it, expect, vi, beforeEach } from "vitest";

interface FakePagerenderOptions {
  pagerender?: (pageData: { getTextContent: () => Promise<{ items: { str: string }[] }> }) => Promise<string>;
}

const pdfParse = vi.fn(async (_buffer: Buffer, options?: FakePagerenderOptions) => {
  if (options?.pagerender) {
    await options.pagerender({ getTextContent: async () => ({ items: [{ str: "Page one text" }] }) });
    await options.pagerender({ getTextContent: async () => ({ items: [{ str: "Page two text" }] }) });
  }
  return { text: "Page one text Page two text", numpages: 2 };
});
vi.mock("pdf-parse", () => ({ default: pdfParse }));

const { extractText } = await import("./extract-text");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("extractText", () => {
  describe("PDF", () => {
    it("returns one block per page, with page numbers, via pdf-parse's pagerender callback", async () => {
      const blocks = await extractText(Buffer.from(""), "PDF");
      expect(blocks).toEqual([
        { text: "Page one text", pageNumber: 1 },
        { text: "Page two text", pageNumber: 2 },
      ]);
    });

    it("drops blank pages rather than emitting an empty block", async () => {
      pdfParse.mockImplementationOnce(async (_buffer: Buffer, options?: FakePagerenderOptions) => {
        await options!.pagerender!({ getTextContent: async () => ({ items: [{ str: "  " }] }) });
        await options!.pagerender!({ getTextContent: async () => ({ items: [{ str: "Real content" }] }) });
        return { text: "", numpages: 2 };
      });

      const blocks = await extractText(Buffer.from(""), "PDF");
      expect(blocks).toEqual([{ text: "Real content", pageNumber: 2 }]);
    });
  });

  describe("MARKDOWN", () => {
    it("splits into one block per heading, preserving the heading text", async () => {
      const markdown = "# Intro\nIntro content.\n\n## Details\nDetail content.";
      const blocks = await extractText(Buffer.from(markdown, "utf-8"), "MARKDOWN");

      expect(blocks).toEqual([
        { heading: "Intro", text: "Intro content." },
        { heading: "Details", text: "Detail content." },
      ]);
    });

    it("keeps content before the first heading as a headingless block", async () => {
      const markdown = "Preamble text.\n\n# Section\nSection content.";
      const blocks = await extractText(Buffer.from(markdown, "utf-8"), "MARKDOWN");

      expect(blocks[0]).toEqual({ heading: undefined, text: "Preamble text." });
      expect(blocks[1]).toEqual({ heading: "Section", text: "Section content." });
    });
  });

  describe("TEXT", () => {
    it("returns the whole trimmed text as a single headingless block", async () => {
      const blocks = await extractText(Buffer.from("  plain text content  ", "utf-8"), "TEXT");
      expect(blocks).toEqual([{ text: "plain text content" }]);
    });

    it("returns no blocks for empty/whitespace-only input", async () => {
      const blocks = await extractText(Buffer.from("   ", "utf-8"), "TEXT");
      expect(blocks).toEqual([]);
    });
  });

  describe("DOCX", () => {
    it("throws a clear not-implemented error rather than silently returning nothing", async () => {
      await expect(extractText(Buffer.from(""), "DOCX")).rejects.toThrow(/not implemented/i);
    });
  });
});
