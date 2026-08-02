import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { UPLOAD_DIR } from "@/lib/media/providers/local";

/**
 * Public read (lesson images/videos render for every student, not just
 * admins) — but only for keys that have a matching Media row, so this can
 * never be used to browse arbitrary files under storage/uploads. Upload only
 * happens through the requireRole-gated admin action.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const key = segments.join("/");

  if (key.length === 0 || key.includes("..")) {
    return new NextResponse("Not found", { status: 404 });
  }

  const media = await prisma.media.findFirst({ where: { key, provider: "LOCAL" } });
  if (!media) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const buffer = await readFile(path.join(UPLOAD_DIR, key));
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": media.mimeType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
