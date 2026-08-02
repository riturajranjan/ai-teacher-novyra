import { describe, it, expect } from "vitest";

import { contentBlockSchema, lessonContentSchema } from "./content-blocks";

describe("contentBlockSchema", () => {
  it("accepts a valid heading block", () => {
    expect(contentBlockSchema.safeParse({ type: "heading", level: 2, text: "Intro" }).success).toBe(true);
  });

  it("rejects a heading level outside 1-3", () => {
    expect(contentBlockSchema.safeParse({ type: "heading", level: 4, text: "Intro" }).success).toBe(false);
  });

  it("accepts a table block whose rows all match the header count", () => {
    const result = contentBlockSchema.safeParse({ type: "table", headers: ["A", "B"], rows: [["1", "2"]] });
    expect(result.success).toBe(true);
  });

  it("rejects a table block whose row length doesn't match the headers", () => {
    const result = contentBlockSchema.safeParse({ type: "table", headers: ["A", "B"], rows: [["1"]] });
    expect(result.success).toBe(false);
  });

  it("accepts a well-formed image block", () => {
    const result = contentBlockSchema.safeParse({ type: "image", mediaId: "m1", url: "/api/media/m1", alt: "diagram" });
    expect(result.success).toBe(true);
  });

  it("rejects an unknown block type", () => {
    expect(contentBlockSchema.safeParse({ type: "quote", text: "hi" }).success).toBe(false);
  });

  it("rejects a paragraph block with empty text", () => {
    expect(contentBlockSchema.safeParse({ type: "paragraph", text: "" }).success).toBe(false);
  });
});

describe("lessonContentSchema", () => {
  it("rejects an empty array", () => {
    expect(lessonContentSchema.safeParse([]).success).toBe(false);
  });

  it("accepts a mix of valid block types", () => {
    const result = lessonContentSchema.safeParse([
      { type: "heading", level: 1, text: "Title" },
      { type: "paragraph", text: "Body" },
      { type: "formula", latex: "E=mc^2" },
    ]);
    expect(result.success).toBe(true);
  });

  it("rejects the whole array if one block is invalid", () => {
    const result = lessonContentSchema.safeParse([
      { type: "paragraph", text: "Body" },
      { type: "code", language: "js" }, // missing `code`
    ]);
    expect(result.success).toBe(false);
  });
});
