import { expect, test } from "bun:test";
import { mkdtemp, rm, readFile, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { galleryArtwork } from "./source-values.ts";
import { readAtlasGalleryImage } from "./gallery.ts";
import { acquireAtlasSource } from "./source-acquisition.ts";
import sources from "./assets/patch-gallery/sources.json";

const icon = (part: number) => `UI_RelicIcon_15004_${part}`;
const path = (part: number) => `gallery/gi/${icon(part)}.webp`;
const slots = ["equip_ring", "equip_necklace", "equip_dress", "equip_bracer", "equip_shoes"];
const placeholders = [1, 2, 3, 4, 5].map(part => ({ fieldPath: `detail.parts.${slots[part - 1]}.icon`,
  originalValue: icon(part), status: "placeholder", placeholder: true, localPath: "gallery/_placeholder/unknown.svg" }));

test("bundled patches resolve all-placeholder records by game and preserve downloaded artwork", async () => {
  const root = await mkdtemp(join(tmpdir(), "lotus-atlas-patch-"));
  try {
    const lookup = galleryArtwork(placeholders, "gi");
    for (const part of [1, 2, 3, 5]) {
      const resolved = lookup(`detail.parts.${slots[part - 1]}.icon`);
      expect(resolved).toBe(path(part));
      expect(await readAtlasGalleryImage(root, "gi", resolved)).toEqual(
        await readFile(new URL(`./assets/patch-gallery/gi/${icon(part)}.webp`, import.meta.url)));
    }
    expect(lookup("detail.parts.equip_bracer.icon")).toBeUndefined();
    expect(galleryArtwork(placeholders, "hsr")()).toBeUndefined();
    expect(await readAtlasGalleryImage(root, "hsr", path(1))).toBeUndefined();
    expect(await readAtlasGalleryImage(root, "gi", path(1), 10)).toBeUndefined();
    await mkdir(join(root, "gallery/gi"), { recursive: true });
    await writeFile(join(root, path(1)), Buffer.from("retained artwork"));
    expect(await readAtlasGalleryImage(root, "gi", path(1))).toEqual(Buffer.from("retained artwork"));
    const existing = { ...placeholders[0], status: "downloaded", placeholder: false, localPath: "gallery/gi/retained.webp" };
    expect(galleryArtwork([...placeholders, existing], "gi")(existing.fieldPath!)).toBe(existing.localPath);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("source 404s acquire four pinned patches and keep the unprovided fifth icon missing", async () => {
  const root = await mkdtemp(join(tmpdir(), "lotus-atlas-patch-acquire-"));
  const name = "冰之川与雪之砂";
  const effects = { 19: { name: { zh: name }, desc: { zh: "fixture" } },
    20: { name: { zh: name }, desc: { zh: "fixture2" } } };
  try {
    const result = await acquireAtlasSource(join(root, "candidate"), [{ game: "gi", pageId: "artifact", version: "7.1" }],
      undefined, async url => {
        if (url.endsWith("/artifact.json")) return Response.json({ 15004: { id: 15004, icon: icon(4), rank: [4, 5], set: effects } });
        if (url.endsWith("/artifact/15004.json")) return Response.json({ id: 15004, icon: icon(4), rank: [4, 5], need: [2, 4],
          affix: [{ affix_id: 19, name, desc: "fixture" }, { affix_id: 20, name, desc: "fixture2" }],
          parts: Object.fromEntries(slots.map((slot, index) => [slot, { name: slot, icon: icon(index + 1) }])) });
        if (/\/assets\/gi\/UI_RelicIcon_15004_[1-5]\.webp$/u.test(url)) return new Response(null, { status: 404 });
        throw new Error(`Unexpected URL ${url}`);
      });
    expect(result).toMatchObject({ imageCount: 4, missingImageCount: 1 });
    const item = await Bun.file(join(root, "candidate/data/items/zh/gi/artifact/15004.json")).json();
    for (const source of sources) {
      expect(item.meta.images).toContainEqual(expect.objectContaining({ localPath: source.file.replace("assets/patch-gallery/", "gallery/"),
        status: "downloaded", placeholder: false, remoteUrl: source.sourceUrl, sha256: source.sha256 }));
    }
    expect(item.meta.images.find((image: any) => image.fieldPath === "icon").placeholder).toBe(true);
  } finally { await rm(root, { recursive: true, force: true }); }
});
