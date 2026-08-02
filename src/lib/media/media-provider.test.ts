import { describe, it, expect, afterEach } from "vitest";

import { getMediaProvider } from "./media-provider";

const ORIGINAL_ENV = process.env.MEDIA_PROVIDER;

afterEach(() => {
  if (ORIGINAL_ENV === undefined) delete process.env.MEDIA_PROVIDER;
  else process.env.MEDIA_PROVIDER = ORIGINAL_ENV;
});

describe("getMediaProvider", () => {
  it("defaults to local when MEDIA_PROVIDER is unset", () => {
    delete process.env.MEDIA_PROVIDER;

    expect(getMediaProvider().name).toBe("local");
  });

  it("defaults to local for an unrecognized value rather than throwing", () => {
    process.env.MEDIA_PROVIDER = "dropbox";

    expect(getMediaProvider().name).toBe("local");
  });

  it("honors an explicit s3/cloudinary request via the env var", () => {
    process.env.MEDIA_PROVIDER = "s3";
    expect(getMediaProvider().name).toBe("s3");

    process.env.MEDIA_PROVIDER = "cloudinary";
    expect(getMediaProvider().name).toBe("cloudinary");
  });

  it("an explicit preferred argument overrides the env var", () => {
    process.env.MEDIA_PROVIDER = "local";

    expect(getMediaProvider("s3").name).toBe("s3");
  });
});
