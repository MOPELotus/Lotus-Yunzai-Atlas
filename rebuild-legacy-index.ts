import { samePath } from "../../packages/storage/private-path.ts";
import { createTranslator as createTextTranslator } from "../../packages/i18n/index.ts";
import messageCatalog from "./i18n/zh-CN.json";
const $t = createTextTranslator("atlas", messageCatalog.messages);
import { atlasLocales, defaultAtlasLocale } from "./locale.ts";
import { readdir, realpath } from "node:fs/promises";
import { basename, join } from "node:path";
import { candidateJson } from "./validate-candidate.ts";
import { atlasSourceOrigin } from "./source-transport.ts";
import { compareKey, object } from "./source-values.ts";

const gameFolders = new Map([["gi", $t("rebuild-legacy-index.text_d1597c51ed")], ["hsr", $t("rebuild-legacy-index.text_a2927891f0")], ["zzz", $t("rebuild-legacy-index.text_b1110352c9")]]);
const maxEntries = 20_000;
const safeId = /^[a-z0-9_][a-z0-9_.+-]{0,127}$/iu;
const safePage = /^[a-z][a-z0-9_-]*(?:\/[a-z][a-z0-9_-]*)*$/iu;

interface Entry {
  readonly id: string;
  readonly name: string;
  readonly path: string;
  readonly rarity: string;
}

interface Page {
  readonly folder: string;
  readonly version: string;
  readonly sourceUrl: string;
  readonly records: Map<string, Entry>;
}

function validName(value: unknown): value is string {
  return typeof value === "string" && value.trim() === value && value.length > 0 && value.length <= 512 &&
    !/[\p{Cc}\p{Cf}]/u.test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function sanitizeFolder(value: string) {
  return value.replace(/[<>:"/\\|?*\u0000-\u001f]/gu, "_").replace(/\s+/gu, " ").trim() || "_";
}

function invalid() {
  return new Error($t("rebuild-legacy-index.text_0d7c419083"));
}

// The fixed old exporter used 语言/游戏/分类/稀有度/展示名.json. The native exporter uses game/page/id.json.
export async function rebuildLegacyAtlasIndex(root: string, requestedLocale = defaultAtlasLocale,
  lookup?: { readonly query: string; readonly game?: string }): Promise<Buffer> {
  const localeDirectory = `items/${atlasLocales[requestedLocale].folder}`;
  const games = new Map<string, Map<string, Page>>();
  let entries = 0;
  const query = compareKey(lookup?.query ?? "");
  const game = lookup?.game;
  const folder = game && gameFolders.get(game);

  async function visit(relative: string, parts: readonly string[]) {
    const directory = join(root, relative);
    if (parts.length > 7 || !samePath(await realpath(directory), directory)) throw invalid();
    const contents = await readdir(directory, { withFileTypes: true });
    contents.sort((left, right) => left.name < right.name ? -1 : left.name > right.name ? 1 : 0);
    for (const file of contents) {
      if (file.isSymbolicLink() || /[\\\p{Cc}]/u.test(file.name)) throw invalid();
      if (!parts.length && file.isDirectory() && (file.name === "异环" || file.name === "nte" ||
          (folder && file.name !== folder && file.name !== game))) continue;
      const path = `${relative}/${file.name}`;
      if (file.isDirectory()) await visit(path, [...parts, file.name]);
      else if (file.name.endsWith(".json")) {
        if (!file.isFile() || ++entries > maxEntries) throw invalid();
        if (lookup && !compareKey(basename(file.name, ".json")).includes(query)) continue;
        addItem(await candidateJson(root, path), path, parts, file.name);
      }
    }
  }

  function addItem(value: unknown, path: string, parts: readonly string[], filename: string) {
    const { meta, content } = object(value);
    const { gameId, gameFolder, locale, localeFolder, pageId, pageFolder, recordId, name, rarity, version, sourceUrl, sourcePath, hasDetail } = object(meta);
    const { list, detail } = object(content);
    if (typeof gameId !== "string" || gameFolders.get(gameId) !== gameFolder || typeof gameFolder !== "string" ||
        locale !== requestedLocale || localeFolder !== atlasLocales[requestedLocale].folder || !validName(pageFolder) || !validName(rarity) || !validName(name) ||
        typeof recordId !== "string" || !safeId.test(recordId) || typeof version !== "string" || !safeId.test(version) ||
        typeof pageId !== "string" || !safePage.test(pageId) || typeof sourcePath !== "string" ||
        !sourcePath.startsWith(`${version}/`) || !/^[a-z0-9_.+-]+(?:\/[a-z0-9_-]+)*\/[a-z0-9_-]+\.json$/iu.test(sourcePath) ||
        sourceUrl !== `${atlasSourceOrigin}/${gameId}/${sourcePath}` || !isRecord(list) || typeof hasDetail !== "boolean" ||
        (hasDetail ? !isRecord(detail) && !Array.isArray(detail) : detail !== null)) throw invalid();
    if (sourcePath.slice(version.length + 1, -".json".length).replace(new RegExp(`^${requestedLocale}/`, "u"), "") !== pageId) throw invalid();
    const folder = parts.join("/");
    const originalFolder = [gameFolder, pageFolder, rarity].map(sanitizeFolder).join("/");
    const originalName = sanitizeFolder(name);
    const original = folder === originalFolder && (filename === `${originalName}.json` || filename === `${originalName}__${recordId}.json`);
    const native = folder === `${gameId}/${pageId}` && filename === `${recordId}.json`;
    if (!original && !native) throw invalid();

    const pages = games.get(gameId) ?? new Map<string, Page>();
    games.set(gameId, pages);
    const page = pages.get(pageId) ?? { folder: pageFolder, version, sourceUrl, records: new Map<string, Entry>() };
    if (page.folder !== pageFolder || page.version !== version || page.sourceUrl !== sourceUrl || page.records.has(recordId)) throw invalid();
    page.records.set(recordId, { id: recordId, name, rarity, path });
    pages.set(pageId, page);
  }

  await visit(localeDirectory, []);
  if (!games.size) throw invalid();
  const indexedGames = [...games].map(([game, pages]) => {
    const indexedPages = [...pages].map(([id, { folder, records, version, sourceUrl }]) => [id, {
      folder, version, sourceUrl, recordCount: records.size, records: Object.fromEntries(records),
    }] as const);
    return [game, { locales: { [requestedLocale]: { pages: Object.fromEntries(indexedPages) } } }] as const;
  });
  return Buffer.from(JSON.stringify({ games: Object.fromEntries(indexedGames) }));
}
