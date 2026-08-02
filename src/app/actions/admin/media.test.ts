import { describe, it, expect, vi, beforeEach } from "vitest";
import { File as NodeFile } from "node:buffer";

// Node < 20 doesn't define `File` as a global (Next.js's runtime does, via
// undici) -- polyfilled here so `file instanceof File` inside media.ts
// resolves against the same constructor these tests build File objects with.
if (typeof globalThis.File === "undefined") {
  // @ts-expect-error -- Node's node:buffer File is structurally compatible with the DOM File type this test needs.
  globalThis.File = NodeFile;
}

const requireAdmin = vi.fn();
vi.mock("@/lib/rbac", () => ({ requireAdmin }));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));

const upload = vi.fn();
const del = vi.fn(async () => {});
const getMediaProvider = vi.fn(() => ({ name: "local", upload, delete: del }));
vi.mock("@/lib/media/media-provider", () => ({ getMediaProvider }));

const createMediaRecord = vi.fn();
const deleteMediaRecord = vi.fn();
const getMediaById = vi.fn();
vi.mock("@/lib/admin/mediaDal", () => ({ createMediaRecord, deleteMediaRecord, getMediaById }));

const { uploadMediaAction, deleteMediaAction } = await import("./media");

const admin = { id: "admin-1", role: "CONTENT_ADMIN" };

function formDataWithFile(file: File) {
  const formData = new FormData();
  formData.set("file", file);
  return formData;
}

beforeEach(() => {
  vi.clearAllMocks();
  requireAdmin.mockResolvedValue(admin);
});

describe("uploadMediaAction", () => {
  it("rejects a disallowed mime type before calling the storage provider", async () => {
    const file = new File(["data"], "malware.exe", { type: "application/x-msdownload" });

    const result = await uploadMediaAction(formDataWithFile(file));

    expect("error" in result).toBe(true);
    expect(upload).not.toHaveBeenCalled();
  });

  it("uploads via the active provider and records a Media row owned by the acting admin", async () => {
    upload.mockResolvedValue({ key: "abc-photo.png", url: "/api/media/abc-photo.png" });
    createMediaRecord.mockResolvedValue({ id: "media-1", url: "/api/media/abc-photo.png", mimeType: "image/png" });
    const file = new File(["data"], "photo.png", { type: "image/png" });

    const result = await uploadMediaAction(formDataWithFile(file));

    expect(result).toEqual({
      success: true,
      media: { id: "media-1", url: "/api/media/abc-photo.png", mimeType: "image/png" },
    });
    expect(createMediaRecord).toHaveBeenCalledWith(
      expect.objectContaining({ provider: "LOCAL", key: "abc-photo.png", uploadedById: "admin-1" }),
    );
  });

  it("surfaces a provider failure as a returned error rather than throwing", async () => {
    upload.mockRejectedValue(new Error("disk full"));
    const file = new File(["data"], "photo.png", { type: "image/png" });

    const result = await uploadMediaAction(formDataWithFile(file));

    expect(result).toEqual({ error: "disk full" });
    expect(createMediaRecord).not.toHaveBeenCalled();
  });
});

describe("deleteMediaAction", () => {
  it("returns an error when the media row doesn't exist", async () => {
    getMediaById.mockResolvedValue(null);

    const result = await deleteMediaAction("missing");

    expect(result).toEqual({ error: "Media not found." });
  });

  it("deletes from the storage provider and the database", async () => {
    getMediaById.mockResolvedValue({ id: "media-1", key: "abc-photo.png", provider: "LOCAL" });

    const result = await deleteMediaAction("media-1");

    expect(result).toEqual({ success: true });
    expect(del).toHaveBeenCalledWith("abc-photo.png");
    expect(deleteMediaRecord).toHaveBeenCalledWith("media-1");
  });
});
