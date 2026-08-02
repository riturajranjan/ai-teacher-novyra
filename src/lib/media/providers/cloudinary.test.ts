import { describe, it, expect } from "vitest";

import { CloudinaryMediaProvider } from "./cloudinary";

describe("CloudinaryMediaProvider", () => {
  const provider = new CloudinaryMediaProvider();

  it("upload throws since no real Cloudinary SDK call is wired up yet", async () => {
    await expect(
      provider.upload({ buffer: Buffer.from("x"), filename: "a.png", mimeType: "image/png" }),
    ).rejects.toThrow("Cloudinary storage is not configured yet.");
  });

  it("delete throws for the same reason", async () => {
    await expect(provider.delete("some-key")).rejects.toThrow("Cloudinary storage is not configured yet.");
  });
});
