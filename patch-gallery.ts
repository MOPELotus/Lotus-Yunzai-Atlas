import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import sources from "./assets/patch-gallery/sources.json";

const patches = new Map(sources.map(source => [source.file.replace("assets/patch-gallery/", "gallery/"), source]));

export function atlasPatchGalleryPath(game: string, originalValue: string): string | undefined {
  const path = `gallery/${game}/${originalValue}.webp`;
  return patches.has(path) ? path : undefined;
}

export function atlasPatchSourceUrl(game: string, originalValue: string): string | undefined {
  return patches.get(`gallery/${game}/${originalValue}.webp`)?.sourceUrl;
}

export async function readAtlasPatchImage(game: string, path: string, maxBytes: number): Promise<Buffer | undefined> {
  if (!path.startsWith(`gallery/${game}/`)) return;
  const source = patches.get(path);
  if (!source || source.bytes > maxBytes) return;
  const bytes = await readFile(new URL(source.file, import.meta.url));
  if (bytes.length !== source.bytes || createHash("sha256").update(bytes).digest("hex") !== source.sha256) {
    throw new Error(`Atlas patch checksum mismatch: ${path}`);
  }
  return bytes;
}
