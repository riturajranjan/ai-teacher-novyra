/**
 * Rasterizes public/icons/icon.svg into the PNG sizes the manifest and
 * apple-touch-icon need. Re-run this (npm run generate:icons) any time the
 * source SVG or brand colors change — the PNGs are committed output, not
 * generated at build time.
 */
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ICONS_DIR = path.join(ROOT, "..", "public", "icons");
const BACKGROUND = "#0b1326";

async function main() {
  await mkdir(ICONS_DIR, { recursive: true });
  const svg = await readFile(path.join(ICONS_DIR, "icon.svg"));

  await sharp(svg).resize(192, 192).png().toFile(path.join(ICONS_DIR, "icon-192.png"));
  await sharp(svg).resize(512, 512).png().toFile(path.join(ICONS_DIR, "icon-512.png"));
  await sharp(svg)
    .resize(180, 180)
    .flatten({ background: BACKGROUND })
    .png()
    .toFile(path.join(ICONS_DIR, "apple-touch-icon.png"));

  // Maskable icons must keep visually important content inside an ~80% safe
  // zone, since the OS may crop the outer edges into a circle/squircle mask.
  const maskableForeground = await sharp(svg).resize(410, 410).toBuffer();
  await sharp({ create: { width: 512, height: 512, channels: 4, background: BACKGROUND } })
    .composite([{ input: maskableForeground, gravity: "center" }])
    .png()
    .toFile(path.join(ICONS_DIR, "icon-512-maskable.png"));

  console.log("Generated icon-192.png, icon-512.png, icon-512-maskable.png, apple-touch-icon.png");
}

main();
