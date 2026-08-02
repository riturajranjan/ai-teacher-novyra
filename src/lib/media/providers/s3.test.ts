import { describe, it, expect } from "vitest";

import { S3MediaProvider } from "./s3";

describe("S3MediaProvider", () => {
  const provider = new S3MediaProvider();

  it("upload throws since no real S3 SDK call is wired up yet", async () => {
    await expect(
      provider.upload({ buffer: Buffer.from("x"), filename: "a.png", mimeType: "image/png" }),
    ).rejects.toThrow("S3 storage is not configured yet.");
  });

  it("delete throws for the same reason", async () => {
    await expect(provider.delete("some-key")).rejects.toThrow("S3 storage is not configured yet.");
  });
});
