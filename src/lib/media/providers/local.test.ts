import { describe, it, expect, afterEach } from "vitest";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { LocalMediaProvider, UPLOAD_DIR } from "./local";

const provider = new LocalMediaProvider();
const uploadedKeys: string[] = [];

afterEach(async () => {
  await Promise.all(uploadedKeys.map((key) => provider.delete(key)));
  uploadedKeys.length = 0;
});

describe("LocalMediaProvider", () => {
  it("writes the file to disk and returns a servable /api/media url", async () => {
    const result = await provider.upload({
      buffer: Buffer.from("hello"),
      filename: "notes.txt",
      mimeType: "text/plain",
    });
    uploadedKeys.push(result.key);

    expect(result.url).toBe(`/api/media/${result.key}`);
    expect(result.key).toContain("notes.txt");

    const stored = await readFile(path.join(UPLOAD_DIR, result.key), "utf-8");
    expect(stored).toBe("hello");
  });

  it("sanitizes an unsafe filename instead of writing outside the upload directory", async () => {
    const result = await provider.upload({
      buffer: Buffer.from("x"),
      filename: "../../etc/passwd",
      mimeType: "text/plain",
    });
    uploadedKeys.push(result.key);

    expect(result.key).not.toContain("..");
    expect(result.key).not.toContain("/");
  });

  it("delete removes the file and is safe to call again on an already-missing key", async () => {
    const result = await provider.upload({ buffer: Buffer.from("x"), filename: "temp.txt", mimeType: "text/plain" });

    await provider.delete(result.key);

    await expect(readFile(path.join(UPLOAD_DIR, result.key))).rejects.toThrow();
    await expect(provider.delete(result.key)).resolves.toBeUndefined();
  });
});
